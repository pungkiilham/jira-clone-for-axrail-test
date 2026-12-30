# TicketBox — Jira-style Ticketing System

![CI](https://github.com/pungkiilham/jira-clone-for-axrail-test/actions/workflows/ci.yml/badge.svg)

A lightweight ticketing prototype (Board → List views; data-driven status columns) built with **agentic AI** as the Axrail IT Project Manager pre-employment test. Built in **one focused working day** (Sun 27 Dec 2026, 12:14–13:05 WIB sprint) by a 4-agent AI team — 1 orchestrator/PM, 2 parallel dev agents, 1 QA agent — directed by one human product owner; hardened 29 Dec (E2E + CI, bug fixes, docs sync); 30 Dec post-demo feedback (ticket detail as a dedicated page + shared-store hardening).

> **Scope note:** this clones Jira's *core loop* — ticket → board → assign → comment. Everything beyond it is either deliberately simplified or logged as phase 2 in the [BRD](docs/BRD.md) (§3 WON'T list). The gaps are decisions, not oversights.

## ✨ Features

- **Kanban board** — data-driven status columns (seeded: Backlog → To Do → In Progress → Done → Paused → Blocker), drag & drop (dnd-kit), click-vs-drag guarded
- **Ticket CRUD** — title, description, status, priority (Low/Med/High), assignee, project
- **Assignment** — route tickets to users; assignee chip on every card (role on hover)
- **Comments** (the stakeholder's hard MUST) — author + timestamp, append-only, Ctrl+Enter to submit, empty comments rejected
- **Search & filter** — by text, project, assignee, priority
- **List view** — Board ⇄ List toggle; flat or grouped by **project / person**; shares the same filters; rows open the ticket detail
- **Ticket detail page** — clicking a card/row opens `/tickets/[id]` as a dedicated page (30 Dec stakeholder feedback): deep-linkable, real browser history, edit · assign · comments · attachments · delete
- **Project grouping** — every ticket belongs to a project; filter + colored chip on cards; new-ticket project select
- **Manage panel (⚙) — add & delete** (edit/rename = phase 2): **people with roles**, **projects** (auto key + color), and **custom progress states** (columns); delete guards: removing a person unassigns their tickets, projects/states in use (or last remaining) are protected with a clear reason
- **Attachments (proof files)** — attach files to a ticket (≤1 MB each, image thumbnails, download, delete); author + size + timestamp shown; cascade-deleted with the ticket
- **Persistence** — localStorage behind an abstracted store (SQLite swap = one file); corrupt-data guard; quota-safe writes; Reset button restores seed
- **Light/dark mode** — toggle in header, persisted, defaults to system preference, anti-flash script
- **Automated tests** — Vitest unit suite (36) + Playwright E2E (create → assign → move → comment → reload), gated by **GitHub Actions CI**: lint → typecheck → unit → build → E2E ("tester is a tool")

## 🧱 Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript strict) + React 19 |
| Styling | Tailwind CSS 4 (class-based dark variant) |
| Drag & drop | dnd-kit |
| Data | localStorage via `src/lib/store.ts` (pure functions, fully unit-tested) |
| Tests | Vitest — `npm test` |

## 🚀 Run it

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # 36/36 unit tests
npm run test:e2e     # Playwright E2E (auto-starts dev server on :3100)
npm run build        # production build
```

## 🏗️ Architecture (30-second version)

```
page.tsx ── useAppData() ── shared data contract (AppDataApi)
   ├── Board ── BoardColumn ×3 ── TicketCard (draggable)
   ├── tickets/[id]/page.tsx ── TicketDetail (detail · edit · assign · comments · delete)
   └── NewTicketModal (create form) + ManageModal (entities)
            │
      useAppData.ts (module-level shared store — one state, one writer per window)
            │
      store.ts (pure mutation functions)
            │
      localStorage["ticketbox_v5"]
```

One rule: **every mutation flows UI → api method → pure store function → state → persist → re-render.** No side channels. Full detail in the [TRD](docs/TRD.md).

## 📚 Documentation

| Doc | What |
|---|---|
| [docs/BRD.md](docs/BRD.md) | Business requirements — MoSCoW scope, WON'T list, agent wave plan, risks, decision log |
| [docs/PLAN.md](docs/PLAN.md) | Execution plan — 4-agent team structure, waves, timeline, TODO checklist, demo script |
| [docs/ERD.md](docs/ERD.md) | Data model — User / Ticket / Comment / Project / State / Attachment, relationship rules, phase-2 migration path |
| [docs/TRD.md](docs/TRD.md) | Technical design — contracts, data flow, dnd-kit design, testing strategy, runbook |
| [docs/AI_PROCESS.md](docs/AI_PROCESS.md) | **The AI process deliverable** — 4-agent team, prompt log, human-vs-AI decision log, failure log, wave timeline, honest metrics |

## 🤖 Built with agentic AI

- **Orchestrator/PM** (OpenCode · MiMo drafting + Qwen4 review): BRD, frozen contracts, integration, QA gates, commits
- **Dev A agent**: board trio (Board / BoardColumn / TicketCard) + drag & drop
- **Dev B agent**: TicketModal + NewTicketModal (comments MUST) — TicketModal later became `TicketDetail`, a dedicated page (30 Dec feedback)
- **QA agent**: verification gate — tests, typecheck, build, smoke test, BRD compliance review → `QA_REPORT_wave1.md`

Waves, gates, and the failure/decision log are documented in [docs/PLAN.md](docs/PLAN.md).

---

*Prototype · Dec 2026 · Pungki Ilham — data lives in your browser only.*
