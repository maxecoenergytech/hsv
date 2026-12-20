# Vasudha PMS — Hotel Serenity Villa ERP & Restaurant POS (India)

A **modular monolith** ERP platform built with **pnpm + Turborepo**, **Next.js (App Router)**, **Prisma**, **Auth.js**, and an **Outbox-pattern Event Bus**, delivering **Hospitality (Hotel PMS + Restaurant POS + KDS)** as its first business module.

## Quick Start

```bash
pnpm install
pnpm --filter @aranya/db db:push
pnpm --filter @aranya/db db:seed
pnpm --filter @aranya/web dev
```

Open `http://localhost:3000/login` and use any 1-click demo role (password: `password123`).

## Architecture & Module Map

- `packages/core`: Auth.js, fine-grained RBAC, Company/Branch/FY, Document Numbering, AuditLog, Module Registry.
- `packages/events`: Typed Zod event contracts (`docs/events.md`) + Outbox publisher & idempotent consumer.
- `packages/accounting`: Double-entry General Ledger (balanced-entry invariant in integer paise) & Trial Balance.
- `packages/inventory`: Warehouses, Kitchen Stores, Stock Ledger & Reorder Alerts.
- `packages/hospitality`: Front Office, Reservations (double-booking prevention), Guest Folio, India GST Slabs, Restaurant POS, KDS & Recipe deduction.

## How to Add a New Module

1. Create `packages/<module-name>` with `package.json` (`@aranya/<module-name>`) and `src/index.ts`.
2. Register the module key in `packages/core/src/modules.ts` (`MODULE_REGISTRY`).
3. Subscribe to or emit events via `packages/events` (`emitOutboxEvent` / `runIdempotentConsumer`).
4. Add routes under `apps/web/src/app/(app)/<module-name>/`.
