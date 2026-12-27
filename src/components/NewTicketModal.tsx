"use client";

// NewTicketModal — create-a-ticket form (Dev B).
// Status is always "todo" for new tickets (no status field shown).

import { useState } from "react";
import type { FormEvent } from "react";
import type { AppDataApi } from "@/lib/useAppData";
import type { Priority } from "@/lib/types";
import { PRIORITY_LABELS } from "@/lib/types";
import { statesSorted } from "@/lib/store";
import { Modal } from "@/components/Modal";

export interface NewTicketModalProps {
  api: AppDataApi;
  onClose: () => void;
}

const PRIORITIES = Object.keys(PRIORITY_LABELS) as Priority[];

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-[#1F4E5F] focus:outline-none focus:ring-1 focus:ring-[#1F4E5F] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:focus:border-teal-400 dark:focus:ring-teal-400";
const labelClass = "text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400";
const primaryBtnClass =
  "rounded-lg bg-[#1F4E5F] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#19404E] disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-[#2a6a80]";

export function NewTicketModal({ api, onClose }: NewTicketModalProps) {
  const data = api.data;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [assigneeId, setAssigneeId] = useState("");
  const [projectId, setProjectId] = useState("");

  const trimmedTitle = title.trim();
  const canSubmit = data !== null && trimmedTitle.length > 0;
  // Default to the first project until the user picks one
  const effectiveProjectId = projectId || data?.projects[0]?.id || "";

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSubmit || !effectiveProjectId) return;
    api.createTicket({
      title: trimmedTitle,
      description: description.trim(),
      priority,
      assigneeId: assigneeId || null,
      projectId: effectiveProjectId,
    });
    onClose();
  }

  return (
    <Modal title="New Ticket" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {data === null && (
          <p className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-500 dark:bg-gray-800 dark:text-gray-400">
            Loading… the form will be ready in a moment.
          </p>
        )}

        {/* Title (required) */}
        <div>
          <label htmlFor="new-ticket-title" className={labelClass}>
            Title
          </label>
          <input
            id="new-ticket-title"
            className={`${inputClass} mt-1 font-medium`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            disabled={data === null}
            placeholder="e.g. Login page throws 500 on submit"
            autoFocus
          />
          {trimmedTitle.length === 0 && (
            <p className="mt-1 text-xs text-red-600 dark:text-red-400">Title is required.</p>
          )}
        </div>

        {/* Description */}
        <div>
          <label htmlFor="new-ticket-description" className={labelClass}>
            Description
          </label>
          <textarea
            id="new-ticket-description"
            className={`${inputClass} mt-1 min-h-24 resize-y`}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={data === null}
            placeholder="Add details, steps to reproduce, links…"
          />
        </div>

        {/* Project + Priority + Assignee */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="new-ticket-project" className={labelClass}>
              Project
            </label>
            <select
              id="new-ticket-project"
              className={`${inputClass} mt-1`}
              value={effectiveProjectId}
              onChange={(e) => setProjectId(e.target.value)}
              disabled={data === null}
            >
              {(data?.projects ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.key} · {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="new-ticket-priority" className={labelClass}>
              Priority
            </label>
            <select
              id="new-ticket-priority"
              className={`${inputClass} mt-1 bg-white`}
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              disabled={data === null}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABELS[p]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="new-ticket-assignee" className={labelClass}>
              Assignee
            </label>
            <select
              id="new-ticket-assignee"
              className={`${inputClass} mt-1 bg-white`}
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              disabled={data === null}
            >
              <option value="">Unassigned</option>
              {(data?.users ?? []).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status note — new tickets always start in the first column */}
        <p className="text-[11px] text-gray-400 dark:text-gray-500">
          New tickets start in “{data ? statesSorted(data)[0]?.label ?? "the first column" : "the first column"}”.
        </p>

        <div className="flex justify-end">
          <button type="submit" className={primaryBtnClass} disabled={!canSubmit}>
            Create ticket
          </button>
        </div>
      </form>
    </Modal>
  );
}
