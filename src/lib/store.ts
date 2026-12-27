// Store — single source of truth for tickets, users, comments (BRD §5 architecture).
// Data layer is abstracted behind this module: UI never touches localStorage directly,
// so swapping to SQLite/API later is a one-file change (BRD decision D2).

import type { Ticket, User, Comment, NewTicket, TicketUpdate, Status, TicketFilters } from "./types";
import { SEED_USERS, SEED_TICKETS, SEED_COMMENTS } from "./seed";

const STORAGE_KEY = "ticketbox_v1";

export interface AppData {
  tickets: Ticket[];
  users: User[];
  comments: Comment[];
  nextTicketNum: number;
}

// ---------- persistence adapter ----------

export function freshData(): AppData {
  return {
    tickets: SEED_TICKETS.map((t) => ({ ...t })),
    users: SEED_USERS.map((u) => ({ ...u })),
    comments: SEED_COMMENTS.map((c) => ({ ...c })),
    nextTicketNum: SEED_TICKETS.length + 1,
  };
}

export function loadData(): AppData {
  if (typeof window === "undefined") return freshData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return freshData();
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (
      !Array.isArray(parsed.tickets) ||
      !Array.isArray(parsed.users) ||
      !Array.isArray(parsed.comments)
    ) {
      return freshData(); // corrupt/partial data → safe fallback to seed (QA W1 minor #2)
    }
    return {
      tickets: parsed.tickets,
      users: parsed.users,
      comments: parsed.comments,
      nextTicketNum:
        typeof parsed.nextTicketNum === "number" && Number.isFinite(parsed.nextTicketNum)
          ? parsed.nextTicketNum
          : parsed.tickets.length + 1,
    };
  } catch {
    return freshData();
  }
}

export function saveData(data: AppData): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function resetData(): AppData {
  const data = freshData();
  saveData(data);
  return data;
}

// ---------- pure helpers (unit-testable, no window needed) ----------

export function createTicketIn(data: AppData, input: NewTicket): AppData {
  const now = new Date().toISOString();
  const ticket: Ticket = {
    id: `t${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    key: `TICKET-${data.nextTicketNum}`,
    title: input.title.trim(),
    description: input.description.trim(),
    status: input.status ?? "todo",
    priority: input.priority,
    assigneeId: input.assigneeId ?? null,
    createdAt: now,
    updatedAt: now,
  };
  return {
    ...data,
    tickets: [...data.tickets, ticket],
    nextTicketNum: data.nextTicketNum + 1,
  };
}

export function updateTicketIn(data: AppData, ticketId: string, patch: TicketUpdate): AppData {
  return {
    ...data,
    tickets: data.tickets.map((t) =>
      t.id === ticketId ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t,
    ),
  };
}

export function deleteTicketIn(data: AppData, ticketId: string): AppData {
  return {
    ...data,
    tickets: data.tickets.filter((t) => t.id !== ticketId),
    comments: data.comments.filter((c) => c.ticketId !== ticketId),
  };
}

export function moveTicketToStatus(data: AppData, ticketId: string, status: Status): AppData {
  return updateTicketIn(data, ticketId, { status });
}

export function addCommentIn(
  data: AppData,
  ticketId: string,
  authorId: string,
  body: string,
): AppData {
  const trimmed = body.trim();
  if (!trimmed) return data;
  const comment: Comment = {
    id: `c${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    ticketId,
    authorId,
    body: trimmed,
    createdAt: new Date().toISOString(),
  };
  return { ...data, comments: [...data.comments, comment] };
}

export function commentsForTicket(data: AppData, ticketId: string): Comment[] {
  return data.comments
    .filter((c) => c.ticketId === ticketId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function ticketsByStatus(data: AppData, status: Status): Ticket[] {
  return data.tickets
    .filter((t) => t.status === status)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function userById(data: AppData, userId: string | null): User | null {
  if (!userId) return null;
  return data.users.find((u) => u.id === userId) ?? null;
}

// ---------- filtering (S2 — pure, unit-testable) ----------

export function filterTickets(tickets: Ticket[], filters: TicketFilters): Ticket[] {
  const q = filters.query.trim().toLowerCase();
  return tickets.filter((t) => {
    if (filters.priority !== "all" && t.priority !== filters.priority) return false;
    if (filters.assigneeId === "unassigned" && t.assigneeId !== null) return false;
    if (
      filters.assigneeId !== "all" &&
      filters.assigneeId !== "unassigned" &&
      t.assigneeId !== filters.assigneeId
    ) {
      return false;
    }
    if (
      q &&
      !t.title.toLowerCase().includes(q) &&
      !t.description.toLowerCase().includes(q) &&
      !t.key.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });
}
