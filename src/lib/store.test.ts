import { describe, it, expect } from "vitest";
import {
  createTicketIn, updateTicketIn, deleteTicketIn, moveTicketToStatus,
  addCommentIn, commentsForTicket, ticketsByStatus, userById, filterTickets,
  statesSorted, addUserIn, addProjectIn, addStateIn,
  removeUserIn, removeProjectIn, removeStateIn,
  addAttachmentIn, removeAttachmentIn, attachmentsForTicket, freshData,
} from "./store";
import type { TicketFilters } from "./types";

const freshDataForTest = freshData;

describe("ticket CRUD", () => {
  it("creates a ticket with sequential key and todo default", () => {
    const data = freshDataForTest();
    const before = data.nextTicketNum;
    const next = createTicketIn(data, {
      title: "  Test ticket  ",
      description: " desc ",
      status: "todo",
      priority: "high",
    });
    const created = next.tickets[next.tickets.length - 1];
    expect(created.title).toBe("Test ticket"); // trimmed
    expect(created.description).toBe("desc");
    expect(created.key).toBe(`TICKET-${before}`);
    expect(next.nextTicketNum).toBe(before + 1);
    expect(created.assigneeId).toBeNull();
  });

  it("updates a ticket and bumps updatedAt", () => {
    const data = freshDataForTest();
    const target = data.tickets[0];
    const next = updateTicketIn(data, target.id, { status: "done", assigneeId: "u2" });
    const updated = next.tickets.find((t) => t.id === target.id)!;
    expect(updated.status).toBe("done");
    expect(updated.assigneeId).toBe("u2");
    expect(updated.updatedAt >= target.updatedAt).toBe(true);
    // immutability: original untouched
    expect(data.tickets[0].status).toBe(target.status);
  });

  it("deletes a ticket and its comments", () => {
    const data = freshDataForTest();
    const t4 = data.tickets.find((t) => t.key === "TICKET-4")!;
    expect(data.comments.some((c) => c.ticketId === t4.id)).toBe(true);
    const next = deleteTicketIn(data, t4.id);
    expect(next.tickets.find((t) => t.id === t4.id)).toBeUndefined();
    expect(next.comments.some((c) => c.ticketId === t4.id)).toBe(false);
  });
});

describe("board & comments", () => {
  it("moves a ticket between statuses", () => {
    const data = freshDataForTest();
    const t3 = data.tickets.find((t) => t.key === "TICKET-3")!;
    const next = moveTicketToStatus(data, t3.id, "done");
    expect(next.tickets.find((t) => t.id === t3.id)!.status).toBe("done");
  });

  it("groups tickets by status", () => {
    const data = freshDataForTest();
    const todo = ticketsByStatus(data, "todo");
    expect(todo.length).toBeGreaterThan(0);
    expect(todo.every((t) => t.status === "todo")).toBe(true);
  });

  it("appends comments in order with author", () => {
    const data = freshDataForTest();
    const t3 = data.tickets.find((t) => t.key === "TICKET-3")!;
    let next = addCommentIn(data, t3.id, "u2", "Sarah", "first");
    next = addCommentIn(next, t3.id, "u3", "Budi", "second");
    const comments = commentsForTicket(next, t3.id);
    expect(comments.map((c) => c.body)).toEqual(["first", "second"]);
    expect(comments[0].authorId).toBe("u2");
    expect(comments[0].authorName).toBe("Sarah");
  });

  it("ignores empty comments", () => {
    const data = freshDataForTest();
    const t3 = data.tickets.find((t) => t.key === "TICKET-3")!;
    const before = data.comments.length;
    const next = addCommentIn(data, t3.id, "u1", "Pungki", "   ");
    expect(next.comments.length).toBe(before);
  });

  it("keeps the author snapshot after the user is deleted (referential-integrity bug fix)", () => {
    const data = freshDataForTest();
    const t3 = data.tickets.find((t) => t.key === "TICKET-3")!;
    let next = addCommentIn(data, t3.id, "u2", "Sarah", "evidence attached");
    next = removeUserIn(next, "u2");
    const comments = commentsForTicket(next, t3.id);
    expect(userById(next, "u2")).toBeNull(); // user gone…
    expect(comments[comments.length - 1].authorName).toBe("Sarah"); // …history keeps its author
  });

  it("resolves users", () => {
    const data = freshDataForTest();
    expect(userById(data, "u1")?.name).toBe("Pungki");
    expect(userById(data, null)).toBeNull();
    expect(userById(data, "nope")).toBeNull();
  });
});

const NO_FILTERS: TicketFilters = { query: "", assigneeId: "all", priority: "all", projectId: "all" };

describe("filterTickets (S2)", () => {
  it("returns everything with empty filters", () => {
    const data = freshDataForTest();
    expect(filterTickets(data.tickets, NO_FILTERS).length).toBe(data.tickets.length);
  });

  it("filters by priority", () => {
    const data = freshDataForTest();
    const high = filterTickets(data.tickets, { ...NO_FILTERS, priority: "high" });
    expect(high.length).toBeGreaterThan(0);
    expect(high.every((t) => t.priority === "high")).toBe(true);
  });

  it("filters by assignee and unassigned", () => {
    const data = freshDataForTest();
    const u1 = filterTickets(data.tickets, { ...NO_FILTERS, assigneeId: "u1" });
    expect(u1.every((t) => t.assigneeId === "u1")).toBe(true);
    const unassigned = filterTickets(data.tickets, { ...NO_FILTERS, assigneeId: "unassigned" });
    expect(unassigned.every((t) => t.assigneeId === null)).toBe(true);
  });

  it("searches title, description and key case-insensitively", () => {
    const data = freshDataForTest();
    expect(filterTickets(data.tickets, { ...NO_FILTERS, query: "comments" }).length).toBeGreaterThan(0);
    expect(filterTickets(data.tickets, { ...NO_FILTERS, query: "TICKET-4" }).length).toBe(1);
    expect(filterTickets(data.tickets, { ...NO_FILTERS, query: "zzz-no-match" }).length).toBe(0);
  });

  it("combines filters (AND semantics)", () => {
    const data = freshDataForTest();
    const both = filterTickets(data.tickets, {
      query: "ticket",
      assigneeId: "unassigned",
      priority: "low",
      projectId: "all",
    });
    expect(both.every((t) => t.assigneeId === null && t.priority === "low")).toBe(true);
  });

  it("filters by project", () => {
    const data = freshDataForTest();
    const p1 = filterTickets(data.tickets, { ...NO_FILTERS, projectId: "p1" });
    expect(p1.length).toBeGreaterThan(0);
    expect(p1.every((t) => t.projectId === "p1")).toBe(true);
  });

  it("combines project with priority (AND semantics)", () => {
    const data = freshDataForTest();
    const both = filterTickets(data.tickets, { ...NO_FILTERS, projectId: "p1", priority: "high" });
    expect(both.every((t) => t.projectId === "p1" && t.priority === "high")).toBe(true);
  });
});

describe("projects", () => {
  it("seeds three projects", () => {
    const data = freshDataForTest();
    expect(data.projects.length).toBe(3);
    expect(data.projects.map((p) => p.key)).toEqual(["WEB", "MOB", "INT"]);
  });

  it("every seeded ticket belongs to a known project", () => {
    const data = freshDataForTest();
    const ids = new Set(data.projects.map((p) => p.id));
    expect(data.tickets.every((t) => ids.has(t.projectId))).toBe(true);
  });

  it("createTicketIn defaults projectId to the first project", () => {
    const data = freshDataForTest();
    const next = createTicketIn(data, { title: "No project given", description: "", status: "todo", priority: "low" });
    const created = next.tickets[next.tickets.length - 1];
    expect(created.projectId).toBe(data.projects[0].id);
  });

  it("createTicketIn honors an explicit projectId", () => {
    const data = freshDataForTest();
    const next = createTicketIn(data, { title: "Explicit", description: "", status: "todo", priority: "low", projectId: "p3" });
    expect(next.tickets[next.tickets.length - 1].projectId).toBe("p3");
  });
});

describe("manage entities (people · projects · states)", () => {
  it("seeds six progress states in column order", () => {
    const data = freshDataForTest();
    expect(statesSorted(data).map((s) => s.label)).toEqual([
      "Backlog", "To Do", "In Progress", "Done", "Paused", "Blocker",
    ]);
  });

  it("createTicketIn defaults status to the first state", () => {
    const data = freshDataForTest();
    const next = createTicketIn(data, { title: "No status", description: "", priority: "low" });
    expect(next.tickets[next.tickets.length - 1].status).toBe("backlog");
  });

  it("addUserIn appends with trimmed name + role, rejects empty", () => {
    const data = freshDataForTest();
    const next = addUserIn(data, "  Diana ", " Designer ");
    const added = next.users[next.users.length - 1];
    expect(added.name).toBe("Diana");
    expect(added.role).toBe("Designer");
    expect(addUserIn(next, "   ", "x").users.length).toBe(next.users.length);
  });

  it("addUserIn defaults empty role to Member", () => {
    const data = freshDataForTest();
    const next = addUserIn(data, "Solo", "  ");
    expect(next.users[next.users.length - 1].role).toBe("Member");
  });

  it("addProjectIn derives unique uppercase keys from initials", () => {
    const data = freshDataForTest();
    const next = addProjectIn(data, "Mobile Checkout");
    expect(next.projects[next.projects.length - 1].key).toBe("MC");
    const clash = addProjectIn(next, "Mobile Crunch");
    expect(clash.projects[clash.projects.length - 1].key).toBe("MC2");
  });

  it("addProjectIn rejects empty names", () => {
    const data = freshDataForTest();
    expect(addProjectIn(data, "  ").projects.length).toBe(data.projects.length);
  });

  it("addStateIn appends as last column with a slug id", () => {
    const data = freshDataForTest();
    const next = addStateIn(data, "In Review");
    const added = next.states[next.states.length - 1];
    expect(added.id).toBe("in-review");
    expect(added.order).toBe(6); // seed max order is 5 (Blocker)
    expect(statesSorted(next).map((s) => s.label).at(-1)).toBe("In Review");
  });

  it("addStateIn rejects empty labels", () => {
    const data = freshDataForTest();
    expect(addStateIn(data, " ").states.length).toBe(data.states.length);
  });
});

describe("deletes (Manage panel CRUD)", () => {
  it("removeUserIn removes the user and unassigns their tickets", () => {
    const data = freshDataForTest();
    const owned = data.tickets.filter((t) => t.assigneeId === "u1").length;
    expect(owned).toBeGreaterThan(0);
    const next = removeUserIn(data, "u1");
    expect(next.users.some((u) => u.id === "u1")).toBe(false);
    expect(next.tickets.every((t) => t.assigneeId !== "u1")).toBe(true);
  });

  it("removeProjectIn guards in-use and last project, deletes empty ones", () => {
    const data = freshDataForTest();
    expect(removeProjectIn(data, "p1").projects.length).toBe(3); // has tickets → blocked
    const withEmpty = addProjectIn(data, "Empty Project");
    const emptyId = withEmpty.projects[withEmpty.projects.length - 1].id;
    expect(removeProjectIn(withEmpty, emptyId).projects.length).toBe(3);
    const single = { ...data, projects: [data.projects[0]] };
    expect(removeProjectIn(single, "p1").projects.length).toBe(1); // last-project guard
  });

  it("removeStateIn guards in-use states and the last state, deletes unused ones", () => {
    const data = freshDataForTest();
    expect(removeStateIn(data, "todo").states.length).toBe(6); // has tickets → blocked
    expect(removeStateIn(data, "paused").states.length).toBe(5); // unused seed state → removed
    const single = { ...data, states: [data.states[0]] };
    expect(removeStateIn(single, "backlog").states.length).toBe(1); // last-state guard
  });
});

describe("attachments (evidence)", () => {
  it("seeds one sample attachment on TICKET-4", () => {
    const data = freshDataForTest();
    expect(data.attachments.length).toBe(1);
    const t4 = data.tickets.find((t) => t.key === "TICKET-4")!;
    expect(attachmentsForTicket(data, t4.id).length).toBe(1);
  });

  it("addAttachmentIn appends and lists per ticket", () => {
    const data = freshDataForTest();
    const t3 = data.tickets.find((t) => t.key === "TICKET-3")!;
    const next = addAttachmentIn(data, {
      ticketId: t3.id,
      authorId: "u2",
      authorName: "Sarah",
      fileName: "proof.png",
      size: 123,
      dataUrl: "data:image/png;base64,AAA",
    });
    const list = attachmentsForTicket(next, t3.id);
    expect(list.length).toBe(1);
    expect(list[0].fileName).toBe("proof.png");
    expect(list[0].authorName).toBe("Sarah");
  });

  it("removeAttachmentIn deletes by id", () => {
    const data = freshDataForTest();
    expect(removeAttachmentIn(data, "a1").attachments.length).toBe(0);
  });

  it("deleteTicketIn cascades attachments", () => {
    const data = freshDataForTest();
    const t4 = data.tickets.find((t) => t.key === "TICKET-4")!;
    const next = deleteTicketIn(data, t4.id);
    expect(next.attachments.some((a) => a.ticketId === t4.id)).toBe(false);
  });

  it("addAttachmentIn falls back to 'file' for blank names", () => {
    const data = freshDataForTest();
    const next = addAttachmentIn(data, {
      ticketId: data.tickets[0].id,
      authorId: "u1",
      authorName: "Pungki",
      fileName: "   ",
      size: 1,
      dataUrl: "data:text/plain,x",
    });
    expect(next.attachments[next.attachments.length - 1].fileName).toBe("file");
  });
});
