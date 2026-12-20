# ERP Domain Event Contracts

All cross-module integrations use the **Outbox Pattern** (`OutboxEvent` + `ProcessedEvent`) for guaranteed at-least-once delivery and idempotent consumption. Monetary values are always **integer paise**.

| Event | Producer | Consumer | Action |
| :--- | :--- | :--- | :--- |
| `invoice.finalized` | Hospitality | Accounting | Auto-posts Sales, GST Output, and Receivable/Cash |
| `payment.received` | Hospitality | Accounting | Posts to Cash / Bank / UPI Clearing ledger |
| `pos.sale.completed` | Hospitality | Inventory | Deducts recipe ingredients from Kitchen Store |
| `stock.below_reorder` | Inventory | Purchasing | Suggests a draft Purchase Order |
| `employee.shift.closed` | Hospitality | HR | Records employee attendance & shift hours |
| `night_audit.completed` | Night Audit Job | Accounting | Posts room revenue & locks business day |

All payload schemas are defined and validated with Zod in `packages/events/src/contracts.ts`.
