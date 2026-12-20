import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { prisma, type PosOrderStatus } from '@aranya/db';
import { requirePermission } from '@aranya/core';
import { updateKdsStatus } from '@aranya/hospitality';

async function advanceKdsAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'hospitality', 'update');

  const orderId = String(formData.get('orderId'));
  const status = String(formData.get('status')) as PosOrderStatus;
  await updateKdsStatus(orderId, status);
  revalidatePath('/hospitality/kds');
  revalidatePath('/hospitality/pos');
}

export default async function KdsPage() {
  const session = await auth();
  const user = session?.user as any;

  const orders = await prisma.posOrder.findMany({
    where: { branchId: user.branchId, status: { in: ['NEW', 'PREPARING', 'READY'] } },
    include: { table: true, items: { include: { menuItem: true } } },
    orderBy: { createdAt: 'asc' },
  });

  const nextStatus: Record<string, PosOrderStatus> = {
    NEW: 'PREPARING',
    PREPARING: 'READY',
    READY: 'SERVED',
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight">Kitchen Display System (KDS)</h1>
        <p className="text-sm text-[#6B726E] mt-1">
          Live KOT queue. Marking an order SERVED emits `pos.sale.completed` and deducts recipe stock.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-xl border border-[#E5E0D8] bg-white dark:bg-[#181D1A] p-8 text-center text-sm text-[#6B726E]">
          No active orders in the kitchen queue.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {orders.map((o) => (
            <div
              key={o.id}
              className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="font-mono font-bold text-sm">{o.orderNumber}</span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                    {o.status}
                  </span>
                </div>
                <div className="text-xs text-[#6B726E] mb-3">
                  {o.type} {o.table ? `· ${o.table.name}` : ''}
                </div>
                <ul className="space-y-1 text-sm">
                  {o.items.map((i) => (
                    <li key={i.id}>
                      <strong>{i.quantity}×</strong> {i.menuItem.name}
                    </li>
                  ))}
                </ul>
              </div>

              <form action={advanceKdsAction}>
                <input type="hidden" name="orderId" value={o.id} />
                <input type="hidden" name="status" value={nextStatus[o.status]} />
                <button
                  type="submit"
                  className="w-full py-2 rounded-lg bg-[#1B4332] text-white text-xs font-semibold cursor-pointer"
                >
                  Mark {nextStatus[o.status]}
                </button>
              </form>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
