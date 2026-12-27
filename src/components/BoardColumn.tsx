"use client";

// BoardColumn — droppable column for one status (Dev A).
// Droppable id is the Status string, so Board's onDragEnd can move a ticket by over.id.

import { useDroppable } from "@dnd-kit/core";
import { type Project, type State, type Ticket, type User } from "@/lib/types";
import { TicketCard } from "@/components/TicketCard";

export interface TicketWithAssignee {
  ticket: Ticket;
  assignee: User | null;
  project: Project | null;
}

export interface BoardColumnProps {
  state: State;
  items: TicketWithAssignee[];
  onOpenTicket: (ticketId: string) => void;
}

export function BoardColumn({ state, items, onOpenTicket }: BoardColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: state.id });

  return (
    <section
      ref={setNodeRef}
      className={`flex w-72 shrink-0 flex-col rounded-xl bg-gray-100 p-3 transition-colors dark:bg-gray-900 ${
        isOver ? "bg-teal-50 ring-2 ring-[#1F4E5F]/40 dark:bg-teal-950/40 dark:ring-teal-400/40" : ""
      }`}
      style={{ minHeight: "18rem" }}
    >
      <header className="mb-3 flex items-center justify-between px-1">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-[#1F4E5F] dark:text-teal-300">
          {state.label}
        </h2>
        <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-gray-500 ring-1 ring-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:ring-gray-700">
          {items.length}
        </span>
      </header>

      <div className="flex flex-1 flex-col gap-2">
        {items.length === 0 ? (
          <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-gray-300/70 py-8 text-xs text-gray-400 dark:border-gray-700 dark:text-gray-500">
            No tickets
          </div>
        ) : (
          items.map(({ ticket, assignee, project }) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              assignee={assignee}
              project={project}
              onOpen={onOpenTicket}
            />
          ))
        )}
      </div>
    </section>
  );
}
