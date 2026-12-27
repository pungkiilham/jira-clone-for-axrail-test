// Domain types — the shared contract between UI, store, and tests (BRD §5)

export type Status = "todo" | "in_progress" | "done";

export type Priority = "low" | "medium" | "high";

export interface User {
  id: string;
  name: string;
  avatarColor: string; // hex, for the assignee chip
}

export interface Comment {
  id: string;
  ticketId: string;
  authorId: string;
  body: string;
  createdAt: string; // ISO
}

export interface Ticket {
  id: string;
  key: string; // human-readable, e.g. "TICKET-1"
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  assigneeId: string | null;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export type NewTicket = Pick<Ticket, "title" | "description" | "status" | "priority"> &
  Partial<Pick<Ticket, "assigneeId">>;

export type TicketUpdate = Partial<
  Pick<Ticket, "title" | "description" | "status" | "priority" | "assigneeId">
>;

export type TicketFilters = {
  query: string; // free text: matches title, description, key (case-insensitive)
  assigneeId: string; // "all" | "unassigned" | <userId>
  priority: string; // "all" | "low" | "medium" | "high"
};

export const STATUS_ORDER: Status[] = ["todo", "in_progress", "done"];

export const STATUS_LABELS: Record<Status, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};
