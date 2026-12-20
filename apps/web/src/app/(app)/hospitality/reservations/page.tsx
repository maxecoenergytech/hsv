import Link from 'next/link';
import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { prisma } from '@aranya/db';
import { requirePermission } from '@aranya/core';
import { checkInReservation, createReservation } from '@aranya/hospitality';

async function bookRoomAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'hospitality', 'create');

  await createReservation({
    branchId: user.branchId,
    partyId: String(formData.get('partyId')),
    roomId: String(formData.get('roomId')),
    checkIn: new Date(String(formData.get('checkIn'))),
    checkOut: new Date(String(formData.get('checkOut'))),
    adults: Number(formData.get('adults') || 2),
  });
  revalidatePath('/hospitality/reservations');
}

async function checkInAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'hospitality', 'update');

  await checkInReservation(String(formData.get('reservationId')));
  revalidatePath('/hospitality/reservations');
  revalidatePath('/hospitality/rooms');
}

export default async function ReservationsPage() {
  const session = await auth();
  const user = session?.user as any;

  const [reservations, rooms, guests] = await Promise.all([
    prisma.reservation.findMany({
      where: { branchId: user.branchId },
      include: { room: { include: { roomType: true } }, folio: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.room.findMany({ where: { branchId: user.branchId }, orderBy: { number: 'asc' } }),
    prisma.party.findMany({ where: { companyId: user.companyId, type: 'CUSTOMER' } }),
  ]);

  const guestMap = new Map(guests.map((g) => [g.id, g]));
  const today = new Date().toISOString().slice(0, 10);
  const nextDay = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight">Reservations &amp; Front Desk</h1>
        <p className="text-sm text-[#6B726E] mt-1">Walk-ins, advance bookings, check-in, and double-booking prevention.</p>
      </div>

      <form
        action={bookRoomAction}
        className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-semibold text-[#6B726E] mb-1">Guest</label>
          <select name="partyId" className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent">
            {guests.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#6B726E] mb-1">Room</label>
          <select name="roomId" className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent">
            {rooms.map((r) => (
              <option key={r.id} value={r.id}>
                Room {r.number} ({r.status})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#6B726E] mb-1">Check-In</label>
          <input type="date" name="checkIn" defaultValue={today} className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#6B726E] mb-1">Check-Out</label>
          <input type="date" name="checkOut" defaultValue={nextDay} className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent" />
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-semibold cursor-pointer">
          New Booking
        </button>
      </form>

      <div className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5E0D8] text-left text-xs uppercase text-[#6B726E]">
                <th className="py-2 pr-4">Code</th>
                <th className="py-2 pr-4">Guest</th>
                <th className="py-2 pr-4">Room</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {reservations.map((res) => (
                <tr key={res.id} className="border-b border-[#E5E0D8]/60 last:border-none">
                  <td className="py-2.5 pr-4 font-mono text-xs font-semibold">{res.bookingCode}</td>
                  <td className="py-2.5 pr-4">{guestMap.get(res.partyId)?.name ?? 'Guest'}</td>
                  <td className="py-2.5 pr-4">
                    Room {res.room.number} ({res.room.roomType.name})
                  </td>
                  <td className="py-2.5 pr-4">
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-[#1B4332]/10 text-[#1B4332]">
                      {res.status}
                    </span>
                  </td>
                  <td className="py-2.5 flex items-center gap-2">
                    {res.status === 'CONFIRMED' && (
                      <form action={checkInAction}>
                        <input type="hidden" name="reservationId" value={res.id} />
                        <button type="submit" className="px-3 py-1 rounded bg-[#1B4332] text-white text-xs font-semibold cursor-pointer">
                          Check In
                        </button>
                      </form>
                    )}
                    <Link
                      href={`/hospitality/folio/${res.id}`}
                      className="px-3 py-1 rounded border border-[#E5E0D8] text-xs font-semibold hover:bg-stone-100"
                    >
                      Open Folio
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
