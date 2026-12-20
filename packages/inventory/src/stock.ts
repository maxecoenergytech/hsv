import { prisma } from '@aranya/db';
import { emitOutboxEvent } from '@aranya/events';

export async function recordStockMovement(params: {
  branchId: string;
  warehouseId: string;
  itemId: string;
  qtyDelta: number;
  unitCost: number;
  reason: string;
  refId?: string;
}) {
  const entry = await prisma.stockLedger.create({
    data: {
      warehouseId: params.warehouseId,
      itemId: params.itemId,
      qtyDelta: params.qtyDelta,
      unitCost: params.unitCost,
      reason: params.reason,
      refId: params.refId,
    },
  });

  if (params.qtyDelta < 0) {
    const [item, agg] = await Promise.all([
      prisma.item.findUnique({ where: { id: params.itemId } }),
      prisma.stockLedger.aggregate({
        where: { warehouseId: params.warehouseId, itemId: params.itemId },
        _sum: { qtyDelta: true },
      }),
    ]);
    const currentStock = agg._sum.qtyDelta ?? 0;
    if (item && currentStock <= item.reorderLevel) {
      await emitOutboxEvent(params.branchId, 'stock.below_reorder', {
        branchId: params.branchId,
        warehouseId: params.warehouseId,
        itemId: params.itemId,
        currentStock,
        reorderLevel: item.reorderLevel,
      });
    }
  }

  return entry;
}

export async function getStockSummary(companyId: string, branchId: string) {
  const [items, warehouses, ledgers] = await Promise.all([
    prisma.item.findMany({ where: { companyId }, orderBy: { name: 'asc' } }),
    prisma.warehouse.findMany({ where: { branchId } }),
    prisma.stockLedger.findMany({
      where: { warehouse: { branchId } },
    }),
  ]);

  return items.map((item) => {
    const itemLedgers = ledgers.filter((l) => l.itemId === item.id);
    const qty = itemLedgers.reduce((s, l) => s + l.qtyDelta, 0);
    return {
      ...item,
      currentStock: qty,
      isLowStock: qty <= item.reorderLevel,
      warehousesCount: warehouses.length,
    };
  });
}
