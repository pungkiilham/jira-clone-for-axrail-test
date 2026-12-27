"use client";

// BoardToolbar — search & filter bar above the board (S2 + project grouping).
// Pure presentational: Board owns the filter state and applies it.

import type { Priority, Project, TicketFilters, User } from "@/lib/types";
import { PRIORITY_LABELS } from "@/lib/types";

// Single source of truth for the filter shape — lives in lib/types.
export type BoardFilters = TicketFilters;

export const NO_FILTERS: BoardFilters = {
  query: "",
  assigneeId: "all",
  priority: "all",
  projectId: "all",
};

export function isFiltered(f: BoardFilters): boolean {
  return f.query.trim() !== "" || f.assigneeId !== "all" || f.priority !== "all" || f.projectId !== "all";
}

export interface BoardToolbarProps {
  filters: BoardFilters;
  onChange: (filters: BoardFilters) => void;
  users: User[];
  projects: Project[];
  shown: number;
  total: number;
}

const selectClass =
  "rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs font-medium text-gray-700 focus:border-[#1F4E5F] focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200";

export function BoardToolbar({ filters, onChange, users, projects, shown, total }: BoardToolbarProps) {
  const active = isFiltered(filters);

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      {/* Text search: title, description, key */}
      <input
        type="search"
        value={filters.query}
        onChange={(e) => onChange({ ...filters, query: e.target.value })}
        placeholder="Search tickets…"
        aria-label="Search tickets"
        className="w-56 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#1F4E5F] focus:outline-none focus:ring-1 focus:ring-[#1F4E5F] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-teal-400 dark:focus:ring-teal-400"
      />

      {/* Project filter (grouping) */}
      <select
        value={filters.projectId}
        onChange={(e) => onChange({ ...filters, projectId: e.target.value })}
        aria-label="Filter by project"
        className={selectClass}
      >
        <option value="all">All projects</option>
        {projects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.key} · {p.name}
          </option>
        ))}
      </select>

      {/* Assignee filter */}
      <select
        value={filters.assigneeId}
        onChange={(e) => onChange({ ...filters, assigneeId: e.target.value })}
        aria-label="Filter by assignee"
        className={selectClass}
      >
        <option value="all">All assignees</option>
        <option value="unassigned">Unassigned</option>
        {users.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name}
          </option>
        ))}
      </select>

      {/* Priority filter */}
      <select
        value={filters.priority}
        onChange={(e) => onChange({ ...filters, priority: e.target.value })}
        aria-label="Filter by priority"
        className={selectClass}
      >
        <option value="all">All priorities</option>
        {(Object.keys(PRIORITY_LABELS) as Priority[]).map((p) => (
          <option key={p} value={p}>
            {PRIORITY_LABELS[p]}
          </option>
        ))}
      </select>

      {active && (
        <>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {shown} of {total} tickets
          </span>
          <button
            type="button"
            onClick={() => onChange(NO_FILTERS)}
            className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            Clear filters
          </button>
        </>
      )}
    </div>
  );
}
