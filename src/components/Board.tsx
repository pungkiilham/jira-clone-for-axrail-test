"use client";

// Board — the kanban board (Dev A). Owns DndContext + sensors; columns are
// droppables (id = Status), cards are draggables (data = { ticketId }).
// Dropping a card over a different-status column calls api.moveTicket.

import { useState } from "react";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { filterTickets, projectById, statesSorted, ticketsByStatus, userById } from "@/lib/store";
import type { State } from "@/lib/types";
import type { AppDataApi } from "@/lib/useAppData";
import { BoardColumn, type TicketWithAssignee } from "@/components/BoardColumn";
import { BoardToolbar, NO_FILTERS, type BoardFilters } from "@/components/BoardToolbar";
import { ListView } from "@/components/ListView";

const TOGGLE_ACTIVE =
  "rounded-lg bg-[#1F4E5F] px-3 py-1.5 text-xs font-medium text-white transition";
const TOGGLE_IDLE =
  "rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700";

export interface BoardProps {
  api: AppDataApi;
  onOpenTicket: (ticketId: string) => void;
}

export function Board({ api, onOpenTicket }: BoardProps) {
  // 5px movement threshold so ordinary clicks on cards still fire.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  // S2 — search & filter state (pure filtering lives in store.filterTickets)
  const [filters, setFilters] = useState<BoardFilters>(NO_FILTERS);

  // View toggle — same filtered data, two methods (board / list)
  const [view, setView] = useState<"board" | "list">("board");

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    const data = api.data;
    if (!data || !over) return;

    const activeData = active.data.current as { ticketId?: unknown } | undefined;
    if (typeof activeData?.ticketId !== "string") return;
    const ticketId = activeData.ticketId;

    // Only columns (id = State.id) are droppables; validate defensively.
    const targetState = data.states.find((s) => s.id === over.id);
    if (!targetState) return;

    const ticket = data.tickets.find((t) => t.id === ticketId);
    if (!ticket || ticket.status === targetState.id) return;

    api.moveTicket(ticketId, targetState.id);
  };

  if (!api.data) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-gray-500 dark:text-gray-400">
        Loading board…
      </div>
    );
  }

  const data = api.data;

  const filteredData = { ...data, tickets: filterTickets(data.tickets, filters) };

  const columns: Array<{ state: State; items: TicketWithAssignee[] }> = statesSorted(data).map(
    (state) => ({
      state,
      items: ticketsByStatus(filteredData, state.id).map((ticket) => ({
        ticket,
        assignee: userById(data, ticket.assigneeId),
        project: projectById(data, ticket.projectId),
      })),
    }),
  );

  return (
    <>
      <BoardToolbar
        filters={filters}
        onChange={setFilters}
        users={data.users}
        projects={data.projects}
        shown={filteredData.tickets.length}
        total={data.tickets.length}
      />
      {/* View toggle */}
      <div className="mb-3 flex items-center gap-1" role="group" aria-label="View mode">
        <button
          type="button"
          onClick={() => setView("board")}
          aria-pressed={view === "board"}
          className={view === "board" ? TOGGLE_ACTIVE : TOGGLE_IDLE}
        >
          ▦ Board
        </button>
        <button
          type="button"
          onClick={() => setView("list")}
          aria-pressed={view === "list"}
          className={view === "list" ? TOGGLE_ACTIVE : TOGGLE_IDLE}
        >
          ☰ List
        </button>
      </div>
      {view === "board" ? (
        <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
          {/* Single row, horizontal scroll — columns never wrap (opus review #6) */}
          <div className="flex items-start gap-4 overflow-x-auto pb-2">
            {columns.map(({ state, items }) => (
              <BoardColumn key={state.id} state={state} items={items} onOpenTicket={onOpenTicket} />
            ))}
          </div>
        </DndContext>
      ) : (
        <ListView data={data} tickets={filteredData.tickets} onOpenTicket={onOpenTicket} />
      )}
    </>
  );
}
