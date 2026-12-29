// Store — single source of truth for tickets, users, comments (BRD §5 architecture).
// Data layer is abstracted behind this module: UI never touches localStorage directly,
// so swapping to SQLite/API later is a one-file change (BRD decision D2).

import type { Ticket, User, Comment, Project, State, Attachment, NewTicket, TicketUpdate, TicketFilters } from "./types";
import { SEED_USERS, SEED_TICKETS, SEED_COMMENTS, SEED_PROJECTS, SEED_STATES, SEED_ATTACHMENTS } from "./seed";

const STORAGE_KEY = "ticketbox_v5";

// Prototype files live in localStorage as base64 data URLs — cap each file so the
// ~5MB storage quota isn't blown by a single upload.
export const MAX_ATTACHMENT_BYTES = 1024 * 1024; // 1 MB

// Explicit persistence result — the UI must never assume a save succeeded (GPT review 4.1).
export type SaveResult =
  | { ok: true }
  | { ok: false; reason: "quota" | "unavailable"; message: string };

export interface AppData {
  tickets: Ticket[];
  users: User[];
  projects: Project[];
  states: State[];
  comments: Comment[];
  attachments: Attachment[];
  nextTicketNum: number;
}

// ---------- persistence adapter ----------

export function freshData(): AppData {
  return {
    tickets: SEED_TICKETS.map((t) => ({ ...t })),
    users: SEED_USERS.map((u) => ({ ...u })),
    projects: SEED_PROJECTS.map((p) => ({ ...p })),
    states: SEED_STATES.map((s) => ({ ...s })),
    comments: SEED_COMMENTS.map((c) => ({ ...c })),
    attachments: SEED_ATTACHMENTS.map((a) => ({ ...a })),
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
      !Array.isArray(parsed.projects) ||
      !Array.isArray(parsed.states) ||
      !Array.isArray(parsed.comments) ||
      !Array.isArray(parsed.attachments)
    ) {
      return freshData(); // corrupt/partial data → safe fallback to seed (QA W1 minor #2)
    }
    return {
      tickets: parsed.tickets,
      users: parsed.users,
      projects: parsed.projects,
      states: parsed.states,
      comments: parsed.comments,
      attachments: parsed.attachments,
      nextTicketNum:
        typeof parsed.nextTicketNum === "number" && Number.isFinite(parsed.nextTicketNum)
          ? parsed.nextTicketNum
          : parsed.tickets.length + 1,
    };
  } catch {
    return freshData();
  }
}

export function saveData(data: AppData): SaveResult {
  if (typeof window === "undefined") return { ok: true };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return { ok: true };
  } catch {
    return {
      ok: false,
      reason: "quota",
      message:
        "Browser storage is full — recent changes are NOT saved. Remove an attachment (or press Reset), then retry.",
    };
  }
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
    projectId: input.projectId ?? data.projects[0]?.id ?? "",
    status: input.status ?? statesSorted(data)[0]?.id ?? "todo",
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
    attachments: data.attachments.filter((a) => a.ticketId !== ticketId),
  };
}

export function moveTicketToStatus(data: AppData, ticketId: string, status: string): AppData {
  return updateTicketIn(data, ticketId, { status });
}

export function addCommentIn(
  data: AppData,
  ticketId: string,
  authorId: string,
  authorName: string,
  body: string,
): AppData {
  const trimmed = body.trim();
  if (!trimmed) return data;
  const comment: Comment = {
    id: `c${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    ticketId,
    authorId,
    authorName, // snapshot — survives user deletion (MUST: author + timestamp)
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

export function attachmentsForTicket(data: AppData, ticketId: string): Attachment[] {
  return data.attachments
    .filter((a) => a.ticketId === ticketId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function addAttachmentIn(
  data: AppData,
  input: { ticketId: string; authorId: string; authorName: string; fileName: string; size: number; dataUrl: string },
): AppData {
  const attachment: Attachment = {
    id: `a${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    ticketId: input.ticketId,
    authorId: input.authorId,
    authorName: input.authorName,
    fileName: input.fileName.trim() || "file",
    size: input.size,
    dataUrl: input.dataUrl,
    createdAt: new Date().toISOString(),
  };
  return { ...data, attachments: [...data.attachments, attachment] };
}

export function removeAttachmentIn(data: AppData, attachmentId: string): AppData {
  return { ...data, attachments: data.attachments.filter((a) => a.id !== attachmentId) };
}

export function ticketsByStatus(data: AppData, status: string): Ticket[] {
  return data.tickets
    .filter((t) => t.status === status)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function userById(data: AppData, userId: string | null): User | null {
  if (!userId) return null;
  return data.users.find((u) => u.id === userId) ?? null;
}

export function projectById(data: AppData, projectId: string | null): Project | null {
  if (!projectId) return null;
  return data.projects.find((p) => p.id === projectId) ?? null;
}

// ---------- entity management (Manage panel — people, projects, states) ----------

const AVATAR_PALETTE = [
  "#1F4E5F", "#B45309", "#15803D", "#7C3AED", "#BE123C",
  "#0E7490", "#A16207", "#4D7C0F", "#9D174D", "#1E40AF",
];

export function statesSorted(data: AppData): State[] {
  return [...data.states].sort((a, b) => a.order - b.order);
}

export function addUserIn(data: AppData, name: string, role: string): AppData {
  const trimmed = name.trim();
  if (!trimmed) return data;
  const user: User = {
    id: `u${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: trimmed,
    role: role.trim() || "Member",
    avatarColor: AVATAR_PALETTE[data.users.length % AVATAR_PALETTE.length],
  };
  return { ...data, users: [...data.users, user] };
}

function uniqueKey(base: string, taken: Set<string>): string {
  let key = base;
  let n = 2;
  while (taken.has(key)) key = `${base}${n++}`;
  return key;
}

export function addProjectIn(data: AppData, name: string): AppData {
  const trimmed = name.trim();
  if (!trimmed) return data;
  // auto key: initials of up to 4 words, uppercase (e.g. "Website Redesign" -> "WR")
  const initials = trimmed
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 4)
    .toUpperCase();
  const taken = new Set(data.projects.map((p) => p.key));
  const project: Project = {
    id: `p${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: trimmed,
    key: uniqueKey(initials || "PRJ", taken),
    color: AVATAR_PALETTE[data.projects.length % AVATAR_PALETTE.length],
  };
  return { ...data, projects: [...data.projects, project] };
}

export function addStateIn(data: AppData, label: string): AppData {
  const trimmed = label.trim();
  if (!trimmed) return data;
  const base = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "state";
  const taken = new Set(data.states.map((s) => s.id));
  const maxOrder = data.states.reduce((m, s) => Math.max(m, s.order), -1);
  const state: State = { id: uniqueKey(base, taken), label: trimmed, order: maxOrder + 1 };
  return { ...data, states: [...data.states, state] };
}

// ---------- deletes (Manage panel) ----------
// Rules (guard in store AND in the UI, with user-facing reasons):
// - User: always removable; their tickets become Unassigned (cascade unassign).
// - Project: blocked while it still has tickets, or when it's the last project.
// - State: blocked while tickets are in it, or when it's the last state.

export function removeUserIn(data: AppData, userId: string): AppData {
  return {
    ...data,
    users: data.users.filter((u) => u.id !== userId),
    tickets: data.tickets.map((t) =>
      t.assigneeId === userId
        ? { ...t, assigneeId: null, updatedAt: new Date().toISOString() }
        : t,
    ),
  };
}

export function removeProjectIn(data: AppData, projectId: string): AppData {
  if (data.projects.length <= 1) return data; // keep at least one project
  if (data.tickets.some((t) => t.projectId === projectId)) return data; // in use
  return { ...data, projects: data.projects.filter((p) => p.id !== projectId) };
}

export function removeStateIn(data: AppData, stateId: string): AppData {
  if (data.states.length <= 1) return data; // board needs at least one column
  if (data.tickets.some((t) => t.status === stateId)) return data; // in use
  return { ...data, states: data.states.filter((s) => s.id !== stateId) };
}

// ---------- filtering (S2 — pure, unit-testable) ----------

export function filterTickets(tickets: Ticket[], filters: TicketFilters): Ticket[] {
  const q = filters.query.trim().toLowerCase();
  return tickets.filter((t) => {
    if (filters.projectId !== "all" && t.projectId !== filters.projectId) return false;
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
