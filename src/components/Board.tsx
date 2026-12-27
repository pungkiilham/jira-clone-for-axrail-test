"use client";

// Board — the kanban board (Dev A). Owns DndContext + sensors; columns are
// droppables (id = Status), cards are draggables (data = { ticketId }).
// Dropping a card over a different-status column calls api.moveTicket.

import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { ticketsByStatus, userById } from "@/lib/store";
import { STATUS_ORDER, type Status } from "@/lib/types";
import type { AppDataApi } from "@/lib/useAppData";
import { BoardColumn, type TicketWithAssignee } from "@/components/BoardColumn";

export interface BoardProps {
  api: AppDataApi;
  onOpenTicket: (ticketId: string) => void;
}

export function Board({ api, onOpenTicket }: BoardProps) {
  // 5px movement threshold so ordinary clicks on cards still fire.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    const data = api.data;
    if (!data || !over) return;

    const activeData = active.data.current as { ticketId?: unknown } | undefined;
    if (typeof activeData?.ticketId !== "string") return;
    const ticketId = activeData.ticketId;

    // Only columns (id = Status) are droppables; validate defensively.
    const targetStatus = STATUS_ORDER.find((s) => s === over.id);
    if (!targetStatus) return;

    const ticket = data.tickets.find((t) => t.id === ticketId);
    if (!ticket || ticket.status === targetStatus) return;

    api.moveTicket(ticketId, targetStatus);
  };

  if (!api.data) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-gray-500 dark:text-gray-400">
        Loading board…
      </div>
    );
  }

  const data = api.data;

  const columns: Array<{ status: Status; items: TicketWithAssignee[] }> = STATUS_ORDER.map(
    (status) => ({
      status,
      items: ticketsByStatus(data, status).map((ticket) => ({
        ticket,
        assignee: userById(data, ticket.assigneeId),
      })),
    }),
  );

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="flex flex-wrap items-start gap-4">
        {columns.map(({ status, items }) => (
          <BoardColumn key={status} status={status} items={items} onOpenTicket={onOpenTicket} />
        ))}
      </div>
    </DndContext>
  );
}
