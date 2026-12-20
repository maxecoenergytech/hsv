import { prisma } from '@aranya/db';
import { nextDocumentNumber } from '@aranya/core';
import { emitOutboxEvent } from '@aranya/events';
import { calculateRoomGstPaise } from './gst';

export async function createReservation(params: {
  branchId: string;
  partyId: string;
  roomId: string;
  checkIn: Date;
  checkOut: Date;
  adults?: number;
  notes?: string;
}) {
  if (params.checkOut <= params.checkIn) {
    throw new Error('Check-out date must be after check-in date.');
  }

  // Double-booking prevention
  const overlap = await prisma.reservation.findFirst({
    where: {
      roomId: params.roomId,
      status: { in: ['CONFIRMED', 'CHECKED_IN'] },
      checkIn: { lt: params.checkOut },
      checkOut: { gt: params.checkIn },
    },
  });

  if (overlap) {
    throw new Error(`Room is already booked (${overlap.bookingCode}) for the selected dates.`);
  }

  const bookingCode = await nextDocumentNumber(params.branchId, 'RESERVATION');

  const reservation = await prisma.reservation.create({
    data: {
      branchId: params.branchId,
      bookingCode,
      partyId: params.partyId,
      roomId: params.roomId,
      checkIn: params.checkIn,
      checkOut: params.checkOut,
      adults: params.adults ?? 2,
      notes: params.notes,
      status: 'CONFIRMED',
      folio: { create: {} },
    },
    include: { folio: true },
  });

  // Queue automated confirmation email via Outbox
  await prisma.outboxEvent.create({
    data: {
      branchId: params.branchId,
      eventType: 'reservation.confirmation_email',
      payload: JSON.stringify({
        reservationId: reservation.id,
        bookingCode: reservation.bookingCode,
        partyId: params.partyId,
      }),
      status: 'PENDING',
    },
  });

  return reservation;
}

export async function checkInReservation(reservationId: string) {
  const res = await prisma.reservation.findUnique({
    where: { id: reservationId },
    include: { room: { include: { roomType: true } }, folio: true },
  });
  if (!res) throw new Error('Reservation not found');
  if (res.status !== 'CONFIRMED') throw new Error('Only CONFIRMED reservations can check in');

  const nights = Math.max(1, Math.round((res.checkOut.getTime() - res.checkIn.getTime()) / 86400000));
  const rate = res.room.roomType.baseRate;
  const subtotal = nights * rate;
  const { gstPaise } = calculateRoomGstPaise(rate);
  const totalGst = nights * gstPaise;

  await prisma.$transaction([
    prisma.reservation.update({ where: { id: reservationId }, data: { status: 'CHECKED_IN' } }),
    prisma.room.update({ where: { id: res.roomId }, data: { status: 'OCCUPIED' } }),
    prisma.folioItem.create({
      data: {
        folioId: res.folio!.id,
        type: 'ROOM_CHARGE',
        description: `Room ${res.room.number} (${res.room.roomType.name}) × ${nights} night(s)`,
        amount: subtotal,
        gstAmount: totalGst,
      },
    }),
  ]);
}

export async function recordFolioPayment(params: {
  branchId: string;
  folioId: string;
  method: 'CASH' | 'UPI' | 'CARD';
  amountPaise: number;
  reference?: string;
}) {
  const payment = await prisma.payment.create({
    data: {
      folioId: params.folioId,
      method: params.method,
      amount: params.amountPaise,
      reference: params.reference,
    },
  });

  await emitOutboxEvent(params.branchId, 'payment.received', {
    paymentId: payment.id,
    branchId: params.branchId,
    method: params.method,
    amountPaise: params.amountPaise,
    reference: params.reference,
  });

  return payment;
}

export async function finalizeCheckoutAndInvoice(reservationId: string) {
  const res = await prisma.reservation.findUnique({
    where: { id: reservationId },
    include: { folio: { include: { items: true, payments: true, invoice: true } } },
  });
  if (!res || !res.folio) throw new Error('Reservation or folio not found');
  if (res.folio.invoice) return res.folio.invoice;

  const subtotal = res.folio.items.reduce((s, i) => s + i.amount, 0);
  const gstTotal = res.folio.items.reduce((s, i) => s + i.gstAmount, 0);
  const grandTotal = subtotal + gstTotal;
  const invoiceNumber = await nextDocumentNumber(res.branchId, 'INVOICE');

  const invoice = await prisma.invoice.create({
    data: {
      branchId: res.branchId,
      invoiceNumber,
      folioId: res.folio.id,
      subtotal,
      gstTotal,
      grandTotal,
    },
  });

  await prisma.$transaction([
    prisma.folio.update({ where: { id: res.folio.id }, data: { isSettled: true } }),
    prisma.reservation.update({ where: { id: reservationId }, data: { status: 'CHECKED_OUT' } }),
    prisma.room.update({ where: { id: res.roomId }, data: { status: 'DIRTY' } }),
  ]);

  await emitOutboxEvent(res.branchId, 'invoice.finalized', {
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    branchId: res.branchId,
    subtotalPaise: subtotal,
    gstPaise: gstTotal,
    grandTotalPaise: grandTotal,
    isWalkIn: false,
  });

  return invoice;
}
