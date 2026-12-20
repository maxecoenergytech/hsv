import { auth } from '@/auth';
import { getStockSummary } from '@aranya/inventory';

function formatINR(paise: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(paise / 100);
}

export default async function InventoryPage() {
  const session = await auth();
  const user = session?.user as any;

  const items = await getStockSummary(user.companyId, user.branchId);

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight">Inventory &amp; Kitchen Stores</h1>
        <p className="text-sm text-[#6B726E] mt-1">
          Stock ledger, reorder alerts, and kitchen store balances.
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-6">
        {items.length === 0 ? (
          <p className="text-sm text-[#6B726E]">No inventory items seeded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5E0D8] text-left text-xs uppercase text-[#6B726E]">
                  <th className="py-2 pr-4">SKU</th>
                  <th className="py-2 pr-4">Item</th>
                  <th className="py-2 pr-4">Unit</th>
                  <th className="py-2 pr-4 text-right">Stock</th>
                  <th className="py-2 pr-4 text-right">Reorder</th>
                  <th className="py-2 text-right">Unit Cost</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-b border-[#E5E0D8]/60 last:border-none">
                    <td className="py-2.5 pr-4 font-mono text-xs">{item.sku}</td>
                    <td className="py-2.5 pr-4 font-medium">
                      {item.name}
                      {item.isLowStock && (
                        <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800">
                          Low Stock
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-4 text-[#6B726E]">{item.unitCode}</td>
                    <td className="py-2.5 pr-4 text-right font-semibold">{item.currentStock}</td>
                    <td className="py-2.5 pr-4 text-right text-[#6B726E]">{item.reorderLevel}</td>
                    <td className="py-2.5 text-right font-mono">{formatINR(item.costPaise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
