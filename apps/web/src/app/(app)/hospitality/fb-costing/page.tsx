import { auth } from '@/auth';
import { prisma } from '@aranya/db';

function formatINR(paise: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(paise / 100);
}

export default async function FbCostingPage() {
  const session = await auth();
  const user = session?.user as any;

  const [menuItems, inventoryItems] = await Promise.all([
    prisma.menuItem.findMany({
      where: { category: { companyId: user.companyId } },
      include: { category: true, recipeItems: true },
      orderBy: { name: 'asc' },
    }),
    prisma.item.findMany({ where: { companyId: user.companyId } }),
  ]);

  const itemCostMap = new Map(inventoryItems.map((i) => [i.id, i.costPaise]));

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="font-serif text-3xl font-bold tracking-tight">Food &amp; Beverages Costing</h1>
        <p className="text-sm text-[#6B726E] mt-1">
          Menu item selling price, recipe ingredient cost, and gross margin % (target food cost &le; 30%).
        </p>
      </div>

      <div className="rounded-xl border border-[#E5E0D8] dark:border-[#262D29] bg-white dark:bg-[#181D1A] p-6">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5E0D8] text-left text-xs uppercase text-[#6B726E]">
                <th className="py-2 pr-4">Dish</th>
                <th className="py-2 pr-4">Category</th>
                <th className="py-2 pr-4 text-right">Selling Price</th>
                <th className="py-2 pr-4 text-right">Recipe Cost</th>
                <th className="py-2 text-right">Food Cost %</th>
              </tr>
            </thead>
            <tbody>
              {menuItems.map((m) => {
                const recipeCost = m.recipeItems.reduce(
                  (sum, r) => sum + Math.round((itemCostMap.get(r.itemId) ?? 0) * r.quantity),
                  0
                );
                const costPct = m.price > 0 ? ((recipeCost / m.price) * 100).toFixed(1) : '0.0';
                return (
                  <tr key={m.id} className="border-b border-[#E5E0D8]/60 last:border-none">
                    <td className="py-2.5 pr-4 font-medium">{m.name}</td>
                    <td className="py-2.5 pr-4 text-xs text-[#6B726E]">{m.category.name}</td>
                    <td className="py-2.5 pr-4 text-right font-mono">{formatINR(m.price)}</td>
                    <td className="py-2.5 pr-4 text-right font-mono">{formatINR(recipeCost)}</td>
                    <td className="py-2.5 text-right font-semibold">{costPct}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
