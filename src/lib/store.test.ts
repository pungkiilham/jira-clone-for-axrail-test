import { describe, it, expect } from "vitest";
import {
  createTicketIn, updateTicketIn, deleteTicketIn, moveTicketToStatus,
  addCommentIn, commentsForTicket, ticketsByStatus, userById, freshData,
} from "./store";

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
    let next = addCommentIn(data, t3.id, "u2", "first");
    next = addCommentIn(next, t3.id, "u3", "second");
    const comments = commentsForTicket(next, t3.id);
    expect(comments.map((c) => c.body)).toEqual(["first", "second"]);
    expect(comments[0].authorId).toBe("u2");
  });

  it("ignores empty comments", () => {
    const data = freshDataForTest();
    const t3 = data.tickets.find((t) => t.key === "TICKET-3")!;
    const before = data.comments.length;
    const next = addCommentIn(data, t3.id, "u1", "   ");
    expect(next.comments.length).toBe(before);
  });

  it("resolves users", () => {
    const data = freshDataForTest();
    expect(userById(data, "u1")?.name).toBe("Pungki");
    expect(userById(data, null)).toBeNull();
    expect(userById(data, "nope")).toBeNull();
  });
});
