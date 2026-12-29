// Domain types — the shared contract between UI, store, and tests (BRD §5)

export type Priority = "low" | "medium" | "high";

export interface User {
  id: string;
  name: string;
  role: string; // e.g. "Project Manager", "Developer", "QA"
  avatarColor: string; // hex, for the assignee chip
}

// Progress states are data, not a hardcoded union (Jira-style custom statuses).
// Column order = State.order. Ticket.status holds a State.id.
export interface State {
  id: string;
  label: string;
  order: number;
}

export interface Comment {
  id: string;
  ticketId: string;
  authorId: string; // may dangle after user removal — display uses the authorName snapshot
  authorName: string; // snapshot at write time — history keeps its author identity
  body: string;
  createdAt: string; // ISO
}

// Proof files attached to a ticket (stored as base64 data URLs in the prototype;
// size-capped in the UI — see MAX_ATTACHMENT_BYTES in store.ts).
export interface Attachment {
  id: string;
  ticketId: string;
  authorId: string; // may dangle after user removal — display uses the authorName snapshot
  authorName: string; // snapshot at write time
  fileName: string;
  size: number; // bytes
  dataUrl: string;
  createdAt: string; // ISO
}

export interface Project {
  id: string;
  name: string;
  key: string; // short code shown on cards, e.g. "WEB"
  color: string; // hex, for the dot indicator
}

export interface Ticket {
  id: string;
  key: string; // human-readable, e.g. "TICKET-1"
  title: string;
  description: string;
  projectId: string; // -> Project.id (every ticket belongs to a project)
  status: string; // -> State.id (data-driven progress states)
  priority: Priority;
  assigneeId: string | null;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export type NewTicket = Pick<Ticket, "title" | "description" | "priority"> &
  Partial<Pick<Ticket, "assigneeId" | "projectId" | "status">>;

export type TicketUpdate = Partial<
  Pick<Ticket, "title" | "description" | "status" | "priority" | "assigneeId" | "projectId">
>;

export type TicketFilters = {
  query: string; // free text: matches title, description, key (case-insensitive)
  assigneeId: string; // "all" | "unassigned" | <userId>
  priority: string; // "all" | "low" | "medium" | "high"
  projectId: string; // "all" | <projectId>
};

export type GroupBy = "none" | "project" | "assignee";

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};
