import { z } from 'zod';

export const InvoiceFinalizedSchema = z.object({
  invoiceId: z.string(),
  invoiceNumber: z.string(),
  branchId: z.string(),
  subtotalPaise: z.number().int().nonnegative(),
  gstPaise: z.number().int().nonnegative(),
  grandTotalPaise: z.number().int().nonnegative(),
  isWalkIn: z.boolean().default(false),
});

export const PaymentReceivedSchema = z.object({
  paymentId: z.string(),
  branchId: z.string(),
  method: z.enum(['CASH', 'UPI', 'CARD']),
  amountPaise: z.number().int().positive(),
  reference: z.string().optional(),
});

export const PosSaleCompletedSchema = z.object({
  orderId: z.string(),
  branchId: z.string(),
  items: z.array(
    z.object({
      menuItemId: z.string(),
      quantity: z.number().int().positive(),
    })
  ),
});

export const StockBelowReorderSchema = z.object({
  branchId: z.string(),
  warehouseId: z.string(),
  itemId: z.string(),
  currentStock: z.number(),
  reorderLevel: z.number(),
});

export const EmployeeShiftClosedSchema = z.object({
  branchId: z.string(),
  userId: z.string(),
  shiftDate: z.string(),
  hoursWorked: z.number().positive(),
});

export const NightAuditCompletedSchema = z.object({
  branchId: z.string(),
  businessDate: z.string(),
  roomRevenuePaise: z.number().int().nonnegative(),
  gstPaise: z.number().int().nonnegative(),
});

export const EVENT_SCHEMAS = {
  'invoice.finalized': InvoiceFinalizedSchema,
  'payment.received': PaymentReceivedSchema,
  'pos.sale.completed': PosSaleCompletedSchema,
  'stock.below_reorder': StockBelowReorderSchema,
  'employee.shift.closed': EmployeeShiftClosedSchema,
  'night_audit.completed': NightAuditCompletedSchema,
} as const;

export type EventType = keyof typeof EVENT_SCHEMAS;
export type EventPayload<T extends EventType> = z.infer<(typeof EVENT_SCHEMAS)[T]>;
