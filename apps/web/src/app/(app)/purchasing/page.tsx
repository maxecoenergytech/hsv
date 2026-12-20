import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import { prisma } from '@aranya/db';
import { nextDocumentNumber, requirePermission } from '@aranya/core';

function formatINR(paise: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(paise / 100);
}

async function createPoAction(formData: FormData) {
  'use server';
  const session = await auth();
  const user = session?.user as any;
  requirePermission(user.role, 'purchasing', 'create');

  const poNumber = await nextDocumentNumber(user.branchId, 'PO');
  const partyId = String(formData.get('supplierId'));
  const totalPaise = Math.round(Number(formData.get('totalRupees') || 0) * 100);

  await prisma.purchaseOrder.create({
    data: { branchId: user.branchId, poNumber, partyId, status: 'ORDERED', totalPaise },
  });
  revalidatePath('/purchasing');
}

export default async function PurchasingPage() {
  const session = await auth();
  const user = session?.user as any;

  const [pos, suppliers] = await Promise.all([
    prisma.purchaseOrder.findMany({ where: { branchId: user.branchId }, orderBy: { createdAt: 'desc' } }),
    prisma.party.findMany({ where: { companyId: user.companyId, type: { in: ['SUPPLIER', 'BOTH'] } } }),
  ]);

  const supplierMap = new Map(suppliers.map((s) => [s.id, s.name]));

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight">Purchasing &amp; Suppliers</h1>
        <p className="text-sm text-[#6B726E] mt-1">Purchase orders, goods receipt, and supplier management.</p>
      </div>

      <form
        action={createPoAction}
        className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-5 flex flex-wrap gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-semibold text-[#6B726E] mb-1">Supplier</label>
          <select name="supplierId" className="px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent">
            {suppliers.length === 0 ? (
              <option value="default-supplier">Local Market Supplier</option>
            ) : (
              suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))
            )}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#6B726E] mb-1">Amount (₹)</label>
          <input type="number" name="totalRupees" defaultValue={5000} className="px-3 py-2 rounded-lg border border-[#E5E0D8] text-sm bg-transparent" />
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-semibold cursor-pointer">
          Create PO
        </button>
      </form>

      <div className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-6">
        {pos.length === 0 ? (
          <p className="text-sm text-[#6B726E]">No purchase orders yet.</p>
        ) : (
          <div className="space-y-2 text-sm">
            {pos.map((po) => (
              <div key={po.id} className="flex justify-between py-2 border-b border-[#E5E0D8]/60 last:border-none">
                <span>
                  <strong className="font-mono">{po.poNumber}</strong> · {supplierMap.get(po.partyId) ?? 'Supplier'}
                </span>
                <span className="font-mono font-semibold">{formatINR(po.totalPaise)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
