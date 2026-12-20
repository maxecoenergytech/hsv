import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { prisma } from '@aranya/db';
import { emitOutboxEvent } from '@aranya/events';
import { CsvExportButton } from '@/components/CsvExportButton';

function formatINR(paise: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(paise / 100);
}

async function runNightAuditAction() {
  'use server';
  const session = await auth();
  const user = session?.user as any;

  const invoices = await prisma.invoice.findMany({ where: { branchId: user.branchId } });
  const roomRevenuePaise = invoices.reduce((s, i) => s + i.subtotal, 0);
  const gstPaise = invoices.reduce((s, i) => s + i.gstTotal, 0);

  await emitOutboxEvent(user.branchId, 'night_audit.completed', {
    branchId: user.branchId,
    businessDate: new Date().toISOString().slice(0, 10),
    roomRevenuePaise,
    gstPaise,
  });

  revalidatePath('/reports');
}

export default async function ReportsPage() {
  const session = await auth();
  const user = session?.user as any;

  const [invoices, rooms, orders, audits] = await Promise.all([
    prisma.invoice.findMany({ where: { branchId: user.branchId }, orderBy: { issuedAt: 'desc' } }),
    prisma.room.findMany({ where: { branchId: user.branchId } }),
    prisma.posOrder.findMany({ where: { branchId: user.branchId } }),
    prisma.outboxEvent.findMany({
      where: { branchId: user.branchId, eventType: 'night_audit.completed' },
      take: 5,
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const totalSales = invoices.reduce((s, i) => s + i.grandTotal, 0);
  const totalGst = invoices.reduce((s, i) => s + i.gstTotal, 0);
  const occupied = rooms.filter((r) => r.status === 'OCCUPIED').length;

  const settledOrders = orders.filter((o) => o.isSettled);
  const collectionRows = (['CASH', 'UPI', 'CARD'] as const).map((method) => {
    const matched = settledOrders.filter((o) => o.paymentMethod === method);
    const sum = matched.reduce((s, o) => s + o.totalPaise, 0);
    return { label: `POS ${method}`, count: matched.length, totalPaise: sum, totalRupees: (sum / 100).toFixed(2) };
  });

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold tracking-tight">Reports &amp; Daily Collection</h1>
          <p className="text-sm text-[#6B726E] mt-1">Sales, GST summary, POS collection by payment mode, and Night Audit.</p>
        </div>
        <div className="flex items-center gap-2">
          <CsvExportButton rows={collectionRows} />
          <form action={runNightAuditAction}>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-semibold cursor-pointer">
              Run Night Audit
            </button>
          </form>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-5">
          <div className="text-xs font-semibold uppercase text-[#6B726E]">Invoiced Revenue</div>
          <div className="text-2xl font-serif font-bold mt-2">{formatINR(totalSales)}</div>
          <div className="text-xs text-[#6B726E] mt-1">GST Collected: {formatINR(totalGst)}</div>
        </div>
        <div className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-5">
          <div className="text-xs font-semibold uppercase text-[#6B726E]">Occupancy</div>
          <div className="text-2xl font-serif font-bold mt-2">
            {rooms.length ? Math.round((occupied / rooms.length) * 100) : 0}%
          </div>
          <div className="text-xs text-[#6B726E] mt-1">
            {occupied} / {rooms.length} rooms occupied
          </div>
        </div>
        <div className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-5">
          <div className="text-xs font-semibold uppercase text-[#6B726E]">POS Orders</div>
          <div className="text-2xl font-serif font-bold mt-2">{orders.length}</div>
          <div className="text-xs text-[#6B726E] mt-1">{settledOrders.length} settled directly at POS</div>
        </div>
      </div>

      <div className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-6">
        <h2 className="font-serif text-lg font-bold mb-3">Daily POS Collection by Payment Mode</h2>
        <div className="space-y-2 text-sm">
          {collectionRows.map((row) => (
            <div key={row.label} className="flex justify-between py-2 border-b border-[#E5E0D8]/60 last:border-none">
              <span>
                <strong>{row.label}</strong> ({row.count} order(s))
              </span>
              <span className="font-mono font-semibold">{formatINR(row.totalPaise)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-6">
        <h2 className="font-serif text-lg font-bold mb-3">Night Audit History</h2>
        {audits.length === 0 ? (
          <p className="text-sm text-[#6B726E]">No night audits run yet.</p>
        ) : (
          <div className="space-y-2 text-sm">
            {audits.map((a) => {
              const p = JSON.parse(a.payload) as { businessDate: string; roomRevenuePaise: number; gstPaise: number };
              return (
                <div key={a.id} className="flex justify-between py-2 border-b border-[#E5E0D8]/60 last:border-none">
                  <span>Business Date: {p.businessDate}</span>
                  <span className="font-mono">
                    {formatINR(p.roomRevenuePaise)} (+{formatINR(p.gstPaise)} GST)
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
