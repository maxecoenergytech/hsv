import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { prisma, type PaymentMethod, type PosOrderType } from '@aranya/db';
import { requirePermission } from '@aranya/core';
import { createPosOrder, settlePosOrder, transferPosTable } from '@aranya/hospitality';
import { PrintKotButton } from '@/components/PrintKotButton';

function formatINR(paise: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(paise / 100);
}

async function placeOrderAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'hospitality', 'create');

  const type = String(formData.get('type')) as PosOrderType;
  const tableId = String(formData.get('tableId') || '') || undefined;
  const reservationId = String(formData.get('reservationId') || '') || undefined;
  const deliveryAddress = String(formData.get('deliveryAddress') || '') || undefined;
  const menuItemId = String(formData.get('menuItemId'));
  const quantity = Math.max(1, Number(formData.get('quantity') || 1));

  await createPosOrder({
    branchId: user.branchId,
    type,
    tableId,
    reservationId,
    deliveryAddress,
    items: [{ menuItemId, quantity }],
  });

  revalidatePath('/hospitality/pos');
  revalidatePath('/hospitality/kds');
}

async function transferTableAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'hospitality', 'update');

  await transferPosTable(String(formData.get('orderId')), String(formData.get('newTableId')));
  revalidatePath('/hospitality/pos');
}

async function settleOrderAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'hospitality', 'update');

  await settlePosOrder({
    orderId: String(formData.get('orderId')),
    paymentMethod: String(formData.get('paymentMethod')) as PaymentMethod,
    discountPaise: Math.round(Number(formData.get('discountRupees') || 0) * 100),
    userId: user.id,
    branchId: user.branchId,
  });
  revalidatePath('/hospitality/pos');
  revalidatePath('/reports');
}

export default async function PosPage() {
  const session = await auth();
  const user = session?.user as any;

  const [tables, categories, activeStays, recentOrders] = await Promise.all([
    prisma.diningTable.findMany({ where: { branchId: user.branchId }, orderBy: { name: 'asc' } }),
    prisma.menuCategory.findMany({
      where: { companyId: user.companyId },
      include: { items: { orderBy: { name: 'asc' } } },
    }),
    prisma.reservation.findMany({
      where: { branchId: user.branchId, status: 'CHECKED_IN' },
      include: { room: true },
    }),
    prisma.posOrder.findMany({
      where: { branchId: user.branchId },
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: { table: true, items: { include: { menuItem: true } } },
    }),
  ]);

  const occupiedTableIds = new Set(
    recentOrders.filter((o) => !o.isSettled && o.tableId && o.status !== 'CANCELLED').map((o) => o.tableId!)
  );

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight">Restaurant POS &amp; Billing</h1>
        <p className="text-sm text-[#6B726E] mt-1">
          Table &amp; floor map, Dine-In / Takeaway / Delivery / Room Service, KOT printing, discounts &amp; settlement.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {tables.map((t) => {
          const busy = occupiedTableIds.has(t.id);
          return (
            <div
              key={t.id}
              className={`rounded-xl border p-3 text-center ${
                busy
                  ? 'border-amber-300 bg-amber-50 dark:bg-amber-950/30'
                  : 'border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A]'
              }`}
            >
              <div className="font-serif font-bold text-base">{t.name}</div>
              <div className="text-[11px] text-[#6B726E]">
                {t.capacity} seats · {t.area}
              </div>
              <span
                className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                  busy ? 'bg-amber-200 text-amber-900' : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {busy ? 'BUSY' : 'FREE'}
              </span>
            </div>
          );
        })}
      </div>

      <form
        action={placeOrderAction}
        className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-semibold text-[#6B726E] mb-1">Order Type</label>
          <select name="type" className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent">
            <option value="DINE_IN">DINE_IN</option>
            <option value="TAKEAWAY">TAKEAWAY</option>
            <option value="DELIVERY">DELIVERY</option>
            <option value="ROOM_SERVICE">ROOM_SERVICE</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#6B726E] mb-1">Table</label>
          <select name="tableId" className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent">
            <option value="">-- None --</option>
            {tables.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#6B726E] mb-1">Room / Delivery Address</label>
          <select name="reservationId" className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent mb-1">
            <option value="">-- Room (if Room Svc) --</option>
            {activeStays.map((s) => (
              <option key={s.id} value={s.id}>
                Room {s.room.number} ({s.bookingCode})
              </option>
            ))}
          </select>
          <input
            name="deliveryAddress"
            placeholder="Delivery address (if Delivery)"
            className="w-full px-2.5 py-1.5 rounded-lg border border-[#E5E0D8] text-xs bg-transparent"
          />
        </div>
        <div className="sm:col-span-2 lg:col-span-2">
          <label className="block text-xs font-semibold text-[#6B726E] mb-1">Menu Item</label>
          <select name="menuItemId" className="w-full px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent">
            {categories.flatMap((c) =>
              c.items.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} — {formatINR(i.price)}
                </option>
              ))
            )}
          </select>
        </div>
        <div className="flex gap-2">
          <input
            type="number"
            name="quantity"
            defaultValue={1}
            min={1}
            className="w-16 px-2 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent"
          />
          <button type="submit" className="flex-1 px-4 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-semibold cursor-pointer">
            Send KOT
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-6">
        <h2 className="font-serif text-lg font-bold mb-3">Active &amp; Recent KOTs</h2>
        <div className="space-y-3 text-sm">
          {recentOrders.map((o) => {
            const subtotal = o.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
            return (
              <div key={o.id} className="p-3 rounded-xl border border-[#E5E0D8]/70 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold">
                    <span className="font-mono">{o.orderNumber}</span> · {o.type}{' '}
                    {o.table ? `(${o.table.name})` : ''}
                    {o.deliveryAddress ? ` · ${o.deliveryAddress}` : ''}
                    {o.postedToRoom ? ' · Posted to Room' : ''}
                  </div>
                  <div className="text-xs text-[#6B726E]">
                    {o.items.map((i) => `${i.quantity}× ${i.menuItem.name}`).join(', ')} ·{' '}
                    <strong>{formatINR(o.totalPaise || subtotal)}</strong>
                    {o.isSettled && ` · Settled (${o.paymentMethod})`}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <PrintKotButton
                    orderNumber={o.orderNumber}
                    type={o.type}
                    tableName={o.table?.name}
                    items={o.items.map((i) => ({ name: i.menuItem.name, quantity: i.quantity }))}
                  />

                  {o.type === 'DINE_IN' && !o.isSettled && (
                    <form action={transferTableAction} className="flex items-center gap-1">
                      <input type="hidden" name="orderId" value={o.id} />
                      <select name="newTableId" defaultValue={o.tableId ?? ''} className="text-xs border rounded px-1.5 py-1 bg-transparent">
                        {tables.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                      <button type="submit" className="text-xs px-2 py-1 rounded border cursor-pointer">
                        Move
                      </button>
                    </form>
                  )}

                  {!o.isSettled && !o.postedToRoom && (
                    <form action={settleOrderAction} className="flex items-center gap-1.5">
                      <input type="hidden" name="orderId" value={o.id} />
                      <input
                        type="number"
                        name="discountRupees"
                        placeholder="Disc ₹"
                        min={0}
                        className="w-16 text-xs border rounded px-1.5 py-1 bg-transparent"
                      />
                      <select name="paymentMethod" className="text-xs border rounded px-1.5 py-1 bg-transparent">
                        <option value="UPI">UPI</option>
                        <option value="CASH">CASH</option>
                        <option value="CARD">CARD</option>
                      </select>
                      <button type="submit" className="text-xs px-2.5 py-1 rounded bg-[#1B4332] text-white font-semibold cursor-pointer">
                        Settle
                      </button>
                    </form>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
