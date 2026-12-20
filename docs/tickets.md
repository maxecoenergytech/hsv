# Virtual Team Ticket Board — Phase 0 & Phase 2

Prepared by: **Orchestrator & Project Manager** (per `docs/virtual-team.md`)

## Open Decisions (For Human Lead & Client)
1. **Primary Runtime Stack**: Confirm whether staging/production will standardize on **Next.js + Prisma (`apps/web`)** or **React PWA + FastAPI (`apps/frontend` + `apps/api`)** (both are currently implemented in the monorepo).
2. **Accountant Sign-Off**: Confirm India GST room tariff slabs (0% ≤ ₹1,000, 12% ≤ ₹7,500, 18% > ₹7,500) and 5% restaurant GST + Chart of Accounts mapping.
3. **Guest ID Retention**: Confirm retention & masking policy for Aadhaar/Passport numbers.
4. **Offsite Backup Target**: Confirm `restic` / `pg_dump` encrypted offsite bucket.

---

## Phase 0 & Phase 2 Ticket List

| Ticket | Goal | Owner Role | Reviewer Role | Acceptance Criteria |
| :--- | :--- | :--- | :--- | :--- |
| **T-001** | Finalize Architecture & Event Contracts | Solution Architect | Human Lead | `docs/events.md` & `docs/design-system.md` committed; zero cross-module internal imports. |
| **T-002** | Multi-Tenant Core, RBAC & Audit Log | Backend Developer | Security Reviewer | Every server mutation validates Zod schema + `requirePermission()` + writes `AuditLog`. |
| **T-003** | PostgreSQL + Redis Docker & CI Setup | DevOps Engineer | Solution Architect | `docker compose up -d` starts PostgreSQL & Redis; `.env.example` has zero real secrets. |
| **T-004** | GST & Accounting Configuration | Functional Consultant | Client Accountant | Tax rules (5%, 12%, 18%) & balanced-entry GL (`sum(debit) === sum(credit)`) verified. |
| **T-005** | E2E Guest & Restaurant QA Suite | QA & Test Engineer | Human Lead | Login, Room Check-In, Delivery/Room Service KOT, UPI Settlement, GST Invoice & Reports pass with 0 console errors. |

---

## First Two Weeks Order of Work
- **Days 1–3**: Close open decisions (T-001, T-004) with Human Lead & Client Accountant.
- **Days 4–7**: Lock PostgreSQL + Redis staging environment & Security/RBAC audit (T-002, T-003).
- **Days 8–14**: Full UAT & automated E2E verification across all 7 roles (T-005).
