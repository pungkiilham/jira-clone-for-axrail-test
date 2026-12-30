"use client";

// TicketDetail — the ticket detail view. Rendered as a dedicated page
// (/tickets/[id]) since the 30 Dec stakeholder feedback: a page instead of
// a popup modal — deep-linkable, real browser history, and room for the
// comments/attachments sections.
// Owns: title/description editing (save-on-blur), status/priority/assignee
// selects, comments list + composer (the stakeholder MUST), attachments, delete.

import { useState } from "react";
import type { AppDataApi } from "@/lib/useAppData";
import type { Priority, User } from "@/lib/types";
import { PRIORITY_LABELS } from "@/lib/types";
import { attachmentsForTicket, commentsForTicket, MAX_ATTACHMENT_BYTES, statesSorted, userById } from "@/lib/store";
import { UserChip } from "@/components/UserChip";
import { PriorityBadge } from "@/components/PriorityBadge";

export interface TicketDetailProps {
  api: AppDataApi;
  ticketId: string;
  currentUser: User;
  onClose: () => void; // navigates back to the board (after delete / not-found)
}

const PRIORITIES = Object.keys(PRIORITY_LABELS) as Priority[];

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-[#1F4E5F] focus:outline-none focus:ring-1 focus:ring-[#1F4E5F] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:focus:border-teal-400 dark:focus:ring-teal-400";
const labelClass = "text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400";
const primaryBtnClass =
  "rounded-lg bg-[#1F4E5F] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#19404E] disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-[#2a6a80]";

const MAX_MB = MAX_ATTACHMENT_BYTES / 1024 / 1024;

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("read failed"));
    reader.readAsDataURL(file);
  });
}

export function TicketDetail({ api, ticketId, currentUser, onClose }: TicketDetailProps) {
  const data = api.data;
  const ticket = data ? (data.tickets.find((t) => t.id === ticketId) ?? null) : null;

  const [title, setTitle] = useState(ticket?.title ?? "");
  const [description, setDescription] = useState(ticket?.description ?? "");
  const [commentBody, setCommentBody] = useState("");
  const [attachError, setAttachError] = useState<string | null>(null);
  const [syncedTicketId, setSyncedTicketId] = useState<string | null>(ticket?.id ?? null);

  // Re-sync local drafts when hydration completes (or if the id ever changes
  // within a mounted page). Adjusting state during render, per React docs.
  if (ticket && ticket.id !== syncedTicketId) {
    setSyncedTicketId(ticket.id);
    setTitle(ticket.title);
    setDescription(ticket.description);
    setCommentBody("");
    setAttachError(null);
  }

  if (!data) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 shadow-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
        Loading ticket…
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Ticket not found — it may have been deleted.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-3 rounded-lg bg-[#1F4E5F] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#19404E]"
        >
          ← Back to board
        </button>
      </div>
    );
  }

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
    api.addComment(ticket!.id, currentUser.id, currentUser.name, commentBody);
    setCommentBody("");
  }

  async function handleFiles(files: File[]) {
    for (const file of files) {
      if (file.size > MAX_ATTACHMENT_BYTES) {
        setAttachError(
          `"${file.name}" is ${formatSize(file.size)} — over the ${MAX_MB} MB limit, skipped.`,
        );
        continue;
      }
      try {
        const dataUrl = await readFileAsDataUrl(file);
        api.addAttachment(ticket!.id, currentUser.id, currentUser.name, file.name, file.size, dataUrl);
        setAttachError(null);
      } catch {
        setAttachError(`Could not read "${file.name}".`);
      }
    }
  }

  function handleDelete() {
    if (window.confirm(`Delete ${ticket!.key}? This cannot be undone.`)) {
      api.deleteTicket(ticket!.id);
      onClose();
    }
  }

  const comments = commentsForTicket(data, ticket.id);
  const attachments = attachmentsForTicket(data, ticket.id);

  const stateLabel = statesSorted(data).find((s) => s.id === ticket.status)?.label ?? ticket.status;

  return (
    <article className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6 dark:border-gray-800 dark:bg-gray-900">
      {/* Page heading: key + status/priority */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3 dark:border-gray-800">
        <h1 className="font-mono text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          {ticket.key}
        </h1>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
            {stateLabel}
          </span>
          <PriorityBadge priority={ticket.priority} />
        </div>
      </div>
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
                    <UserChip
                      user={
                        userById(data, c.authorId) ?? {
                          id: "removed",
                          name: c.authorName, // snapshot — history keeps its author after deletion
                          role: "",
                          avatarColor: "#9CA3AF",
                        }
                      }
                    />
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

        {/* Attachments (evidence) */}
        <div>
          <h3 className={labelClass}>
            Attachments ({attachments.length}) — proof files
          </h3>
          {attachments.length === 0 ? (
            <p className="mt-2 text-sm text-gray-400 dark:text-gray-500">No files attached yet.</p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {attachments.map((a) => (
                <li
                  key={a.id}
                  className="flex items-center gap-2 rounded-lg border border-gray-100 bg-gray-50 px-3 py-1.5 dark:border-gray-800 dark:bg-gray-800/60"
                >
                  {a.dataUrl.startsWith("data:image") ? (
                    <img
                      src={a.dataUrl}
                      alt=""
                      className="h-8 w-8 shrink-0 rounded object-cover ring-1 ring-gray-200 dark:ring-gray-700"
                    />
                  ) : (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-gray-200 text-sm dark:bg-gray-700">
                      📄
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-gray-700 dark:text-gray-200">
                      {a.fileName}
                    </span>
                    <span className="block text-[11px] text-gray-400 dark:text-gray-500">
                      {formatSize(a.size)} · {a.authorName} ·{" "}
                      {new Date(a.createdAt).toLocaleString()}
                    </span>
                  </span>
                  <a
                    href={a.dataUrl}
                    download={a.fileName}
                    className="shrink-0 rounded p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-300"
                    title="Download"
                    aria-label={`Download ${a.fileName}`}
                  >
                    ⬇
                  </a>
                  <button
                    type="button"
                    onClick={() => api.removeAttachment(a.id)}
                    className="shrink-0 rounded p-1 text-gray-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                    title="Remove attachment"
                    aria-label={`Remove ${a.fileName}`}
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
          {attachError && (
            <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-600 dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
              {attachError}
            </p>
          )}
          <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700">
            📎 Attach files (max {MAX_MB} MB each)
            <input
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                e.target.value = "";
                if (files.length) void handleFiles(files);
              }}
            />
          </label>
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
    </article>
  );
}
