import { prisma, type PaymentMethod, type PosOrderStatus, type PosOrderType } from '@aranya/db';
import { logAudit } from '@aranya/core';
import { emitOutboxEvent } from '@aranya/events';
import { recordStockMovement } from '@aranya/inventory';
import { calculateRestaurantGstPaise } from './gst';

export async function createPosOrder(params: {
  branchId: string;
  type: PosOrderType;
  tableId?: string;
  reservationId?: string;
  deliveryAddress?: string;
  discountPaise?: number;
  items: { menuItemId: string; quantity: number }[];
}) {
  if (params.items.length === 0) throw new Error('Order must contain at least one item.');

  const menuItems = await prisma.menuItem.findMany({
    where: { id: { in: params.items.map((i) => i.menuItemId) } },
  });
  const menuMap = new Map(menuItems.map((m) => [m.id, m]));

  let subtotal = 0;
  const orderItemsData = params.items.map((i) => {
    const mi = menuMap.get(i.menuItemId);
    if (!mi) throw new Error(`Menu item ${i.menuItemId} not found`);
    subtotal += mi.price * i.quantity;
    return { menuItemId: mi.id, quantity: i.quantity, unitPrice: mi.price };
  });

  const discountPaise = Math.max(0, Math.min(subtotal, params.discountPaise ?? 0));
  const taxable = subtotal - discountPaise;
  const gstPaise = calculateRestaurantGstPaise(taxable, 5);
  const totalPaise = taxable + gstPaise;

  const orderNumber = `KOT-${Date.now().toString().slice(-6)}`;
  const order = await prisma.posOrder.create({
    data: {
      branchId: params.branchId,
      orderNumber,
      type: params.type,
      status: 'NEW',
      tableId: params.tableId || null,
      reservationId: params.reservationId || null,
      deliveryAddress: params.type === 'DELIVERY' ? params.deliveryAddress || 'Customer Delivery' : null,
      postedToRoom: params.type === 'ROOM_SERVICE' && Boolean(params.reservationId),
      discountPaise,
      gstPaise,
      totalPaise,
      items: { create: orderItemsData },
    },
    include: { items: { include: { menuItem: true } } },
  });

  if (params.type === 'ROOM_SERVICE' && params.reservationId) {
    const folio = await prisma.folio.findUnique({ where: { reservationId: params.reservationId } });
    if (folio) {
      await prisma.folioItem.create({
        data: {
          folioId: folio.id,
          type: 'RESTAURANT',
          description: `Room Service ${orderNumber} (${orderItemsData.length} item(s))`,
          amount: taxable,
          gstAmount: gstPaise,
        },
      });
    }
  }

  return order;
}

export async function transferPosTable(orderId: string, newTableId: string) {
  return prisma.posOrder.update({
    where: { id: orderId },
    data: { tableId: newTableId },
  });
}

export async function settlePosOrder(params: {
  orderId: string;
  paymentMethod: PaymentMethod;
  discountPaise?: number;
  userId: string;
  branchId: string;
}) {
  const order = await prisma.posOrder.findUnique({
    where: { id: params.orderId },
    include: { items: true },
  });
  if (!order) throw new Error('Order not found');

  const subtotal = order.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const discountPaise = Math.max(0, Math.min(subtotal, params.discountPaise ?? order.discountPaise));
  const taxable = subtotal - discountPaise;
  const gstPaise = calculateRestaurantGstPaise(taxable, 5);
  const totalPaise = taxable + gstPaise;

  const updated = await prisma.posOrder.update({
    where: { id: params.orderId },
    data: {
      discountPaise,
      gstPaise,
      totalPaise,
      paymentMethod: params.paymentMethod,
      isSettled: true,
    },
  });

  if (discountPaise > 0) {
    await logAudit({
      branchId: params.branchId,
      userId: params.userId,
      module: 'hospitality',
      action: 'POS_DISCOUNT',
      entity: 'PosOrder',
      entityId: order.id,
      details: { orderNumber: order.orderNumber, discountPaise },
    });
  }

  await emitOutboxEvent(params.branchId, 'payment.received', {
    paymentId: updated.id,
    branchId: params.branchId,
    method: params.paymentMethod,
    amountPaise: totalPaise,
    reference: updated.orderNumber,
  });

  return updated;
}

export async function updateKdsStatus(orderId: string, status: PosOrderStatus) {
  const order = await prisma.posOrder.update({
    where: { id: orderId },
    data: { status },
    include: { items: true },
  });

  if (status === 'SERVED') {
    await emitOutboxEvent(order.branchId, 'pos.sale.completed', {
      orderId: order.id,
      branchId: order.branchId,
      items: order.items.map((i) => ({ menuItemId: i.menuItemId, quantity: i.quantity })),
    });

    const kitchenStore = await prisma.warehouse.findFirst({
      where: { branchId: order.branchId, isKitchen: true },
    });
    if (kitchenStore) {
      for (const oi of order.items) {
        const recipes = await prisma.recipeItem.findMany({ where: { menuItemId: oi.menuItemId } });
        for (const r of recipes) {
          await recordStockMovement({
            branchId: order.branchId,
            warehouseId: kitchenStore.id,
            itemId: r.itemId,
            qtyDelta: -(r.quantity * oi.quantity),
            unitCost: 0,
            reason: 'POS_SALE',
            refId: order.id,
          });
        }
      }
    }
  }

  return order;
}
