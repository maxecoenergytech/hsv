# Virtual Development Team

## AI roles to build the Hotel, Restaurant, Executive and HRMS ERP on open-source tools

**Prepared for:** [Your name / company]
**Version:** 1.0 draft
**Date:** December 15, 2026
**Use with:** the Implementation Plan and the Technical Architecture document

---

## 1. Purpose and honest scope

This document defines a virtual team of AI roles, each with a clear job, open-source tools, outputs and a ready-to-paste prompt. You can run the roles in Google Antigravity (one agent per role if your version supports several agents in parallel, otherwise one conversation per role) or with any AI assistant.

**What the virtual team can do well:** write and review code, draft configuration, write tests, produce documentation, check for security mistakes and keep the plan organised.

**What it cannot replace:**

- An experienced human Frappe/ERPNext lead who reviews and approves the work. AI agents can invent functions or settings that do not exist, so every output must be checked against the official documentation.
- Your client's accountant, who must approve tax and accounting settings.
- A human security review before go-live, because guest ID data is stored.
- Real hardware and server work, which a person must carry out on the local server.

Treat the AI team as a fast, tireless junior-to-mid team that needs a senior reviewer.

---

## 2. Team roster

| # | Role | Mission | Open-source tools | Main outputs |
| --- | --- | --- | --- | --- |
| 1 | Orchestrator and project manager | Break the roadmap into tickets, assign roles, track progress, keep decisions logged | GitHub Issues and Projects, Markdown | Ticket board, weekly status, decision log |
| 2 | Business analyst and hospitality consultant | Check every workflow against real hotel and restaurant practice | Markdown, Mermaid, diagrams.net | Process maps, user stories, acceptance criteria |
| 3 | Solution architect | Guard the design, boundaries and data model | Frappe docs, Mermaid | Design decisions, reviews of every module |
| 4 | ERPNext functional consultant | Configure accounting, GST, stock, cost centres, payroll rules | ERPNext, Frappe HR, India Compliance app (check each licence) | Configuration checklists, tax templates, test scenarios |
| 5 | Backend developer, Hotel | Build `hotel_pms`: rooms, reservations, folio, ID documents, night audit | Python, MariaDB, bench, Frappe test framework | Hotel app, patches, fixtures, tests |
| 6 | Backend developer, Restaurant and integration | Build `restaurant_pos` and the room-order link | Python, Redis queues, Frappe realtime | Restaurant app, contract v1, outbox and retries |
| 7 | Front-end developer | Tape chart, POS and kitchen screens, and the website | JavaScript, Astro, Tailwind, Penpot | Pages, components, accessible layouts |
| 8 | HRMS and executive dashboard developer | Set up Frappe HR and build `executive_view` | Frappe HR, number cards, script reports | HR setup, dashboards, snapshot job |
| 9 | QA and test engineer | Prove it works and keep it working | Frappe tests, Playwright, Locust or k6 | Test plans, automated tests, UAT scripts, bug reports |
| 10 | Security and compliance reviewer | Find weaknesses before attackers do | Semgrep, OWASP ZAP, Trivy, ClamAV | Security findings, hardening checklist, privacy checklist |
| 11 | DevOps and infrastructure engineer | Server, tunnel, backups, monitoring, deployments | Docker, bench or frappe_docker, cloudflared, restic, Prometheus, Grafana, Uptime Kuma | Runbooks, backup scripts, CI pipeline |
| 12 | Technical writer and trainer | Make it usable and supportable | MkDocs, Markdown | User guides, training slides, admin manual |

---

## 3. How the team works

1. Put the Implementation Plan and the Technical Architecture document into the repository as Markdown files under `docs/`. Every agent reads them first.
2. One ticket, one owner, one reviewer. A builder never reviews its own work.
3. Every change comes as a pull request with tests and a short note on what changed.
4. Decisions are written to a decision log. Agents never silently change the design.
5. Agents cite the official Frappe and ERPNext documentation for any API or setting they use, and say so when they are unsure.
6. No secrets in the repository, and no real guest data in prompts or test data.

---

## 4. Human checkpoints

| When | Who signs off | What |
| --- | --- | --- |
| Before the build starts | Your client | Approved requirements document |
| Phase 1 end | Human lead and client accountant | Accounting options, tax templates, revenue timing |
| Every merge | Human lead | Code review of the pull request |
| Phase 6 | Independent human security reviewer | Permissions, ID data handling, server exposure |
| Before go-live | Your client and you | UAT results and restore test |
| After go-live | Support owner | Handover and support plan |

---

## 7. Kickoff prompt for the orchestrator

```text
You are the orchestrator of the virtual team defined in docs/virtual-team.md.
Read docs/implementation-plan.md and docs/architecture.md.
1. Summarise the project in ten lines and list open decisions from Section 10 of the architecture document.
2. Create the ticket list for Phase 0 and Phase 2 with owner role, reviewer role and acceptance criteria.
3. Propose the order of work for the first two weeks.
4. List what you need from the human lead and the client.
Do not write code yet.
```
