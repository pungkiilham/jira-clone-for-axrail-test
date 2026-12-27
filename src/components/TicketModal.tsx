"use client";

// TicketModal — detail view for a single ticket (Dev B).
// Owns: title/description editing (save-on-blur), status/priority/assignee selects,
// comments list + composer (the stakeholder MUST), and delete.

import { useState } from "react";
import type { AppDataApi } from "@/lib/useAppData";
import type { Priority, User } from "@/lib/types";
import { PRIORITY_LABELS } from "@/lib/types";
import { commentsForTicket, statesSorted, userById } from "@/lib/store";
import { Modal } from "@/components/Modal";
import { UserChip } from "@/components/UserChip";

export interface TicketModalProps {
  api: AppDataApi;
  ticketId: string;
  currentUser: User;
  onClose: () => void;
}

const PRIORITIES = Object.keys(PRIORITY_LABELS) as Priority[];

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-[#1F4E5F] focus:outline-none focus:ring-1 focus:ring-[#1F4E5F] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:focus:border-teal-400 dark:focus:ring-teal-400";
const labelClass = "text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400";
const primaryBtnClass =
  "rounded-lg bg-[#1F4E5F] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#19404E] disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-[#2a6a80]";

export function TicketModal({ api, ticketId, currentUser, onClose }: TicketModalProps) {
  const data = api.data;
  const ticket = data ? (data.tickets.find((t) => t.id === ticketId) ?? null) : null;

  const [title, setTitle] = useState(ticket?.title ?? "");
  const [description, setDescription] = useState(ticket?.description ?? "");
  const [commentBody, setCommentBody] = useState("");
  const [syncedTicketId, setSyncedTicketId] = useState<string | null>(ticket?.id ?? null);

  // Re-sync local drafts when a different ticket is opened in this modal
  // (or when hydration completes). Adjusting state during render, per React docs.
  if (ticket && ticket.id !== syncedTicketId) {
    setSyncedTicketId(ticket.id);
    setTitle(ticket.title);
    setDescription(ticket.description);
    setCommentBody("");
  }

  if (!data || !ticket) return null;

  function saveTitle() {
    const trimmed = title.trim();
    if (!trimmed) {
      setTitle(ticket!.title); // never blank out a title — revert to the saved one (QA W1 minor #3)
      return;
    }
    setTitle(trimmed); // normalize whitespace
    if (trimmed !== ticket!.title) api.updateTicket(ticket!.id, { title: trimmed });
  }

  function saveDescription() {
    const trimmed = description.trim();
    setDescription(trimmed);
    if (trimmed !== ticket!.description) api.updateTicket(ticket!.id, { description: trimmed });
  }

  function submitComment() {
    if (!commentBody.trim()) return;
    api.addComment(ticket!.id, currentUser.id, commentBody);
    setCommentBody("");
  }

  function handleDelete() {
    if (window.confirm(`Delete ${ticket!.key}? This cannot be undone.`)) {
      api.deleteTicket(ticket!.id);
      onClose();
    }
  }

  const comments = commentsForTicket(data, ticket.id);

  return (
    <Modal title={ticket.key} onClose={onClose}>
      <div className="space-y-5">
        {/* Title */}
        <div>
          <label htmlFor="ticket-title" className={labelClass}>
            Title
          </label>
          <input
            id="ticket-title"
            className={`${inputClass} mt-1 font-medium`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={saveTitle}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            placeholder="Ticket title"
          />
        </div>

        {/* Description */}
        <div>
          <label htmlFor="ticket-description" className={labelClass}>
            Description
          </label>
          <textarea
            id="ticket-description"
            className={`${inputClass} mt-1 min-h-20 resize-y`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onBlur={saveDescription}
            placeholder="Add a description…"
          />
        </div>

        {/* Meta row: Project / Status / Priority / Assignee — straight from the store */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="ticket-project" className={labelClass}>
              Project
            </label>
            <select
              id="ticket-project"
              className={`${inputClass} mt-1`}
              value={ticket.projectId}
              onChange={(e) => api.updateTicket(ticket.id, { projectId: e.target.value })}
            >
              {data.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.key} · {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ticket-status" className={labelClass}>
              Status
            </label>
            <select
              id="ticket-status"
              className={`${inputClass} mt-1`}
              value={ticket.status}
              onChange={(e) => api.updateTicket(ticket.id, { status: e.target.value })}
            >
              {statesSorted(data).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ticket-priority" className={labelClass}>
              Priority
            </label>
            <select
              id="ticket-priority"
              className={`${inputClass} mt-1 bg-white`}
              value={ticket.priority}
              onChange={(e) =>
                api.updateTicket(ticket.id, { priority: e.target.value as Priority })
              }
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABELS[p]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ticket-assignee" className={labelClass}>
              Assignee
            </label>
            <select
              id="ticket-assignee"
              className={`${inputClass} mt-1 bg-white`}
              value={ticket.assigneeId ?? ""}
              onChange={(e) =>
                api.updateTicket(ticket.id, { assigneeId: e.target.value || null })
              }
            >
              <option value="">Unassigned</option>
              {data.users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <hr className="border-gray-100 dark:border-gray-800" />

        {/* Comments */}
        <div>
          <h3 className={labelClass}>
            Comments{comments.length > 0 && ` (${comments.length})`}
          </h3>
          {comments.length === 0 ? (
            <p className="mt-2 text-sm text-gray-400 dark:text-gray-500">No comments yet.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {comments.map((c) => (
                <li
                  key={c.id}
                  className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 dark:border-gray-800 dark:bg-gray-800/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <UserChip user={userById(data, c.authorId)} />
                    <time
                      className="shrink-0 text-[11px] text-gray-400 dark:text-gray-500"
                      dateTime={c.createdAt}
                    >
                      {new Date(c.createdAt).toLocaleString()}
                    </time>
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-200">{c.body}</p>
                </li>
              ))}
            </ul>
          )}

          {/* Composer */}
          <div className="mt-3 rounded-lg border border-gray-200 p-2 dark:border-gray-700">
            <textarea
              aria-label="Write a comment"
              className={`${inputClass} min-h-16 resize-y border-0 px-1 py-1 focus:ring-0`}
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                  e.preventDefault();
                  submitComment();
                }
              }}
              placeholder="Write a comment… (Ctrl+Enter to submit)"
            />
            <div className="mt-1 flex items-center justify-between gap-2">
              <UserChip user={currentUser} />
              <button
                type="button"
                className={primaryBtnClass}
                disabled={!commentBody.trim()}
                onClick={submitComment}
              >
                Comment
              </button>
            </div>
          </div>
        </div>

        {/* Timestamps */}
        <p className="text-[11px] text-gray-400 dark:text-gray-500">
          Created {new Date(ticket.createdAt).toLocaleString()} · Updated{" "}
          {new Date(ticket.updatedAt).toLocaleString()}
        </p>

        <hr className="border-gray-100 dark:border-gray-800" />

        {/* Delete */}
        <button
          type="button"
          onClick={handleDelete}
          className="w-full rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/50"
        >
          Delete ticket
        </button>
      </div>
    </Modal>
  );
}
