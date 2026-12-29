import type { User, Ticket, Comment, Project, State, Attachment } from "./types";

// Seed data so the demo is never an empty board (BRD §2)

export const SEED_USERS: User[] = [
  { id: "u1", name: "Pungki", role: "Project Manager", avatarColor: "#1F4E5F" },
  { id: "u2", name: "Sarah", role: "Developer", avatarColor: "#B45309" },
  { id: "u3", name: "Budi", role: "Developer", avatarColor: "#15803D" },
  { id: "u4", name: "Ayu", role: "Designer", avatarColor: "#7C3AED" },
  { id: "u5", name: "Ken", role: "QA", avatarColor: "#BE123C" },
];

// Progress states are data (add more via the Manage panel) — column order = order field.
// Main flow left→right (Backlog → Done), special states after (Paused, Blocker).
export const SEED_STATES: State[] = [
  { id: "backlog", label: "Backlog", order: 0 },
  { id: "todo", label: "To Do", order: 1 },
  { id: "in_progress", label: "In Progress", order: 2 },
  { id: "done", label: "Done", order: 3 },
  { id: "paused", label: "Paused", order: 4 },
  { id: "blocker", label: "Blocker", order: 5 },
];

export const SEED_PROJECTS: Project[] = [
  { id: "p1", name: "Website Redesign", key: "WEB", color: "#1F4E5F" },
  { id: "p2", name: "Mobile App", key: "MOB", color: "#B45309" },
  { id: "p3", name: "Internal Tools", key: "INT", color: "#15803D" },
];

export const SEED_TICKETS: Ticket[] = [
  {
    id: "t1", key: "TICKET-1", title: "Setup project board columns",
    description: "Board should show To Do / In Progress / Done columns with ticket cards.",
    projectId: "p1", status: "done", priority: "high", assigneeId: "u1",
    createdAt: "2026-12-20T09:00:00.000Z", updatedAt: "2026-12-22T10:00:00.000Z",
  },
  {
    id: "t2", key: "TICKET-2", title: "Ticket creation form",
    description: "Form with title, description, priority. Status defaults to To Do.",
    projectId: "p1", status: "done", priority: "high", assigneeId: "u2",
    createdAt: "2026-12-20T09:05:00.000Z", updatedAt: "2026-12-22T11:00:00.000Z",
  },
  {
    id: "t3", key: "TICKET-3", title: "Assign ticket to user",
    description: "Every ticket can be routed to one seeded user; assignee shown on card.",
    projectId: "p1", status: "in_progress", priority: "high", assigneeId: "u3",
    createdAt: "2026-12-21T08:00:00.000Z", updatedAt: "2026-12-26T14:00:00.000Z",
  },
  {
    id: "t4", key: "TICKET-4", title: "Comments on ticket detail",
    description: "Any user can comment from the ticket itself. Author + timestamp, append in order.",
    projectId: "p1", status: "in_progress", priority: "high", assigneeId: "u1",
    createdAt: "2026-12-21T08:30:00.000Z", updatedAt: "2026-12-27T09:00:00.000Z",
  },
  {
    id: "t5", key: "TICKET-5", title: "Drag & drop between columns",
    description: "Moving a card updates its status. SHOULD item (S1) — cut first if schedule slips.",
    projectId: "p2", status: "todo", priority: "medium", assigneeId: "u4",
    createdAt: "2026-12-22T10:00:00.000Z", updatedAt: "2026-12-22T10:00:00.000Z",
  },
  {
    id: "t6", key: "TICKET-6", title: "Search & filter tickets",
    description: "Filter by status, assignee, priority, project, and free text. SHOULD item (S2).",
    projectId: "p2", status: "in_progress", priority: "medium", assigneeId: null,
    createdAt: "2026-12-22T10:05:00.000Z", updatedAt: "2026-12-27T10:00:00.000Z",
  },
  {
    id: "t7", key: "TICKET-7", title: "Activity trail on ticket",
    description: "Log created / assigned / status-changed / commented events. SHOULD item (S3).",
    projectId: "p3", status: "backlog", priority: "low", assigneeId: "u5",
    createdAt: "2026-12-23T09:00:00.000Z", updatedAt: "2026-12-23T09:00:00.000Z",
  },
  {
    id: "t8", key: "TICKET-8", title: "Board counters per column",
    description: "Show ticket count per status column. COULD item (C1).",
    projectId: "p3", status: "todo", priority: "low", assigneeId: null,
    createdAt: "2026-12-23T09:30:00.000Z", updatedAt: "2026-12-23T09:30:00.000Z",
  },
];

export const SEED_COMMENTS: Comment[] = [
  {
    id: "c1", ticketId: "t4", authorId: "u5", authorName: "Ken",
    body: "Comments must keep author + timestamp — that's the stakeholder's hard MUST.",
    createdAt: "2026-12-26T15:00:00.000Z",
  },
  {
    id: "c2", ticketId: "t4", authorId: "u1", authorName: "Pungki",
    body: "Agreed. Append-only order, newest at the bottom. I'll own this one.",
    createdAt: "2026-12-26T15:05:00.000Z",
  },
];

// One sample proof attachment (1×1 px PNG) so the feature is visible out of the box
export const SEED_ATTACHMENTS: Attachment[] = [
  {
    id: "a1", ticketId: "t4", authorId: "u3", authorName: "Budi",
    fileName: "evidence-screenshot.png",
    size: 68,
    dataUrl:
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    createdAt: "2026-12-26T16:00:00.000Z",
  },
];
