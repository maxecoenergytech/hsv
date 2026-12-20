import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { prisma } from '@aranya/db';
import { requirePermission } from '@aranya/core';
import { finalizeCheckoutAndInvoice, recordFolioPayment } from '@aranya/hospitality';
import { PrintGstInvoiceButton } from '@/components/PrintGstInvoiceButton';

function formatINR(paise: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(paise / 100);
}

async function addExtraAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'hospitality', 'create');

  const reservationId = String(formData.get('reservationId'));
  const folioId = String(formData.get('folioId'));
  const description = String(formData.get('description')).trim();
  const amount = Math.round(Number(formData.get('amountRupees')) * 100);
  const gstAmount = Math.round((amount * 12) / 100);

  await prisma.folioItem.create({
    data: { folioId, type: 'EXTRA', description, amount, gstAmount },
  });
  revalidatePath(`/hospitality/folio/${reservationId}`);
}

async function addPaymentAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'hospitality', 'create');

  const reservationId = String(formData.get('reservationId'));
  const folioId = String(formData.get('folioId'));
  const method = String(formData.get('method')) as 'CASH' | 'UPI' | 'CARD';
  const amountPaise = Math.round(Number(formData.get('amountRupees')) * 100);

  await recordFolioPayment({ branchId: user.branchId, folioId, method, amountPaise });
  revalidatePath(`/hospitality/folio/${reservationId}`);
}

async function checkoutAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'hospitality', 'update');

  const reservationId = String(formData.get('reservationId'));
  await finalizeCheckoutAndInvoice(reservationId);
  revalidatePath(`/hospitality/folio/${reservationId}`);
}

export default async function FolioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const res = await prisma.reservation.findUnique({
    where: { id },
    include: {
      room: { include: { roomType: true } },
      folio: { include: { items: true, payments: true, invoice: true } },
    },
  });

  if (!res || !res.folio) {
    return <div className="p-6 text-sm">Reservation or folio not found.</div>;
  }

  const subtotal = res.folio.items.reduce((s, i) => s + i.amount, 0);
  const gst = res.folio.items.reduce((s, i) => s + i.gstAmount, 0);
  const grandTotal = subtotal + gst;
  const paid = res.folio.payments.reduce((s, p) => s + p.amount, 0);
  const balance = grandTotal - paid;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight">Guest Folio · {res.bookingCode}</h1>
          <p className="text-sm text-[#6B726E]">
            Room {res.room.number} ({res.room.roomType.name}) · Status: {res.status}
          </p>
        </div>
        {res.status === 'CHECKED_IN' && !res.folio.invoice && (
          <form action={checkoutAction}>
            <input type="hidden" name="reservationId" value={res.id} />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-semibold cursor-pointer">
              Check Out &amp; Generate GST Invoice
            </button>
          </form>
        )}
      </div>

      {res.folio.invoice && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 p-4 text-sm flex flex-wrap justify-between items-center gap-3">
          <div>
            <strong>GST Invoice Issued:</strong> {res.folio.invoice.invoiceNumber} ·{' '}
            <span className="font-mono font-bold">{formatINR(res.folio.invoice.grandTotal)}</span>
          </div>
          <PrintGstInvoiceButton
            invoiceNumber={res.folio.invoice.invoiceNumber}
            bookingCode={res.bookingCode}
            roomNumber={res.room.number}
            items={res.folio.items}
            subtotalPaise={res.folio.invoice.subtotal}
            gstPaise={res.folio.invoice.gstTotal}
            grandTotalPaise={res.folio.invoice.grandTotal}
          />
        </div>
      )}

      <div className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-6 space-y-4">
        <h2 className="font-serif text-lg font-bold">Charges</h2>
        {res.folio.items.map((item) => (
          <div key={item.id} className="flex justify-between text-sm py-1.5 border-b border-[#E5E0D8]/60 last:border-none">
            <span>{item.description}</span>
            <span className="font-mono">
              {formatINR(item.amount)} (+{formatINR(item.gstAmount)} GST)
            </span>
          </div>
        ))}
        <div className="pt-2 flex justify-between font-bold text-base">
          <span>Grand Total (incl. GST)</span>
          <span className="font-mono">{formatINR(grandTotal)}</span>
        </div>
        <div className="flex justify-between text-sm text-[#6B726E]">
          <span>Paid ({res.folio.payments.length} payment(s))</span>
          <span className="font-mono">{formatINR(paid)}</span>
        </div>
        <div className="flex justify-between text-sm font-semibold">
          <span>Balance Due</span>
          <span className="font-mono">{formatINR(balance)}</span>
        </div>
      </div>

      {!res.folio.isSettled && (
        <>
          <form
            action={addExtraAction}
            className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-5 flex flex-wrap gap-3 items-end"
          >
            <input type="hidden" name="reservationId" value={res.id} />
            <input type="hidden" name="folioId" value={res.folio.id} />
            <div className="flex-1 min-w-48">
              <label className="block text-xs font-semibold text-[#6B726E] mb-1">Add Extra (Laundry / Minibar / Extra Bed)</label>
              <input name="description" required placeholder="e.g. Laundry Service" className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#6B726E] mb-1">Amount (₹)</label>
              <input type="number" name="amountRupees" defaultValue={500} min={1} className="w-28 px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-lg border border-[#1B4332] text-[#1B4332] text-sm font-semibold cursor-pointer">
              Add Charge
            </button>
          </form>

          <form
            action={addPaymentAction}
          className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-5 flex flex-wrap gap-3 items-end"
        >
          <input type="hidden" name="reservationId" value={res.id} />
          <input type="hidden" name="folioId" value={res.folio.id} />
          <div>
            <label className="block text-xs font-semibold text-[#6B726E] mb-1">Method</label>
            <select name="method" className="px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent">
              <option value="UPI">UPI</option>
              <option value="CASH">CASH</option>
              <option value="CARD">CARD</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#6B726E] mb-1">Amount (₹)</label>
            <input
              type="number"
              step="0.01"
              name="amountRupees"
              defaultValue={(Math.max(0, balance) / 100).toFixed(2)}
              className="px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent"
            />
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-semibold cursor-pointer">
            Record Payment
          </button>
        </form>
        </>
      )}
    </div>
  );
}
