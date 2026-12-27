"use client";

// TicketCard — draggable ticket card on the Board (Dev A).
// Click (not drag) opens the ticket; a real drag suppresses the trailing click.

import { useEffect, useRef } from "react";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import type { Project, Ticket, User } from "@/lib/types";
import { PriorityBadge } from "@/components/PriorityBadge";
import { UserChip } from "@/components/UserChip";

export interface TicketCardProps {
  ticket: Ticket;
  assignee: User | null;
  project: Project | null;
  onOpen: (ticketId: string) => void;
}

export function TicketCard({ ticket, assignee, project, onOpen }: TicketCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: ticket.id,
    data: { ticketId: ticket.id },
  });

  // Guard against the click event the browser fires right after a real drag:
  // remember when a drag ended and swallow clicks that land immediately after.
  const wasDragging = useRef(false);
  const lastDragEndAt = useRef(0);
  useEffect(() => {
    if (isDragging) {
      wasDragging.current = true;
    } else if (wasDragging.current) {
      wasDragging.current = false;
      lastDragEndAt.current = Date.now();
    }
  }, [isDragging]);

  const handleClick = () => {
    if (Date.now() - lastDragEndAt.current < 250) return;
    onOpen(ticket.id);
  };

  return (
    <article
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={handleClick}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={`rounded-lg border border-gray-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md dark:border-gray-700 dark:bg-gray-800 dark:hover:shadow-gray-950/50 ${
        isDragging
          ? "opacity-60 shadow-md ring-2 ring-[#1F4E5F]/30 dark:ring-teal-400/40"
          : "cursor-grab active:cursor-grabbing"
      }`}
    >
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-wide text-gray-400 dark:text-gray-500">
          {ticket.key}
        </span>
        <PriorityBadge priority={ticket.priority} />
      </div>
      <h3 className="mb-2 line-clamp-2 text-sm font-medium leading-snug text-gray-800 dark:text-gray-100">
        {ticket.title}
      </h3>
      <div className="flex items-center justify-between gap-2">
        <UserChip user={assignee} size="sm" />
        {project && (
          <span
            className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-gray-400 dark:text-gray-500"
            title={project.name}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: project.color }}
            />
            {project.key}
          </span>
        )}
      </div>
    </article>
  );
}
