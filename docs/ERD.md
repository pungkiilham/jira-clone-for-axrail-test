# ERD — Data Model

> Prototype storage: browser `localStorage` under key `ticketbox_v1` (single JSON blob).
> The store module (`src/lib/store.ts`) is the only code that touches storage, so migrating to SQLite/Postgres later is a one-file change (BRD decision D2).

## Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ TICKET : "assigned to (0..1 per ticket)"
    USER ||--o{ COMMENT : "authors"
    TICKET ||--o{ COMMENT : "contains"

    USER {
        string id PK "e.g. u1"
        string name "display name"
        string avatarColor "hex, for UserChip"
    }

    TICKET {
        string id PK "generated t<timestamp>_<rand>"
        string key UK "human-readable, e.g. TICKET-4 (sequential)"
        string title "required, trimmed"
        string description "optional"
        string status "todo | in_progress | done"
        string priority "low | medium | high"
        string assigneeId FK "nullable -> USER.id"
        string createdAt ISO
        string updatedAt ISO "bumped on every update"
    }

    COMMENT {
        string id PK "generated c<timestamp>_<rand>"
        string ticketId FK "-> TICKET.id (cascade delete)"
        string authorId FK "-> USER.id"
        string body "trimmed, non-empty enforced"
        string createdAt ISO "comments sorted oldest to newest"
    }
```

## Root object (`AppData`)

```ts
interface AppData {
  tickets: Ticket[];
  users: User[];
  comments: Comment[];
  nextTicketNum: number; // drives the sequential TICKET-n key
}
```

## Relationships & rules

| Rule | Where enforced |
|---|---|
| A ticket has **0 or 1** assignee; `null` = Unassigned | `Ticket.assigneeId: string \| null` |
| Deleting a ticket **deletes its comments** (cascade) | `deleteTicketIn()` filters comments by `ticketId` |
| Comments are **append-only**, ordered oldest → newest | `addCommentIn()` + `commentsForTicket()` sort |
| Empty/whitespace comments are **rejected** | `addCommentIn()` + composer disabled state |
| Titles are **never blank** — empty edit reverts to saved title | `TicketModal.saveTitle()` |
| `ticket.key` is **stable and sequential** (TICKET-1, 2, …) | `nextTicketNum` counter in `AppData` |
| Every mutation updates `updatedAt` | `updateTicketIn()` |

## Seed data (demo never shows an empty board)

- **5 users:** Pungki (u1), Sarah (u2), Budi (u3), Ayu (u4), Ken (u5)
- **8 tickets:** TICKET-1…8 spread across all three statuses, mapping 1:1 to BRD requirement IDs (M1–M6, S1–S3, C1) so the board itself documents the scope
- **2 comments** pre-seeded on TICKET-4 (the comments MUST)

## Phase-2 migration path (WON'T list, logged)

| Now (prototype) | Phase 2 | Migration note |
|---|---|---|
| localStorage JSON blob | SQLite via better-sqlite3 or Postgres | Reimplement `loadData`/`saveData` as async repository calls; UI untouched |
| Client-generated IDs | DB autoincrement/UUID | `key` sequence becomes a DB counter |
| No auth | Real accounts | `currentUser` comes from session instead of picker |
| Single browser | Multi-user realtime | Add WebSocket/SSE layer; store events, not state |
