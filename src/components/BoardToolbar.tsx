"use client";

// BoardToolbar — the single control bar: search + filters on the left,
// view toggle (+ group-by in list view) on the right. One row on desktop
// (right cluster pushed right); wraps gracefully on mobile (search goes
// full-width first, controls wrap below).

import type { GroupBy, Priority, Project, TicketFilters, User } from "@/lib/types";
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
  // View controls (right cluster). Optional so the toolbar stays reusable.
  view?: "board" | "list";
  onViewChange?: (view: "board" | "list") => void;
  groupBy?: GroupBy;
  onGroupByChange?: (groupBy: GroupBy) => void;
}

const selectClass =
  "rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs font-medium text-gray-700 focus:border-[#1F4E5F] focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200";

const toggleActive =
  "rounded-lg bg-[#1F4E5F] px-3 py-1.5 text-xs font-medium text-white transition";
const toggleIdle =
  "rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700";

export function BoardToolbar({
  filters,
  onChange,
  users,
  projects,
  shown,
  total,
  view,
  onViewChange,
  groupBy,
  onGroupByChange,
}: BoardToolbarProps) {
  const active = isFiltered(filters);

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      {/* Text search: title, description, key — full width on mobile */}
      <input
        type="search"
        value={filters.query}
        onChange={(e) => onChange({ ...filters, query: e.target.value })}
        placeholder="Search tickets…"
        aria-label="Search tickets"
        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-[#1F4E5F] focus:outline-none focus:ring-1 focus:ring-[#1F4E5F] sm:w-56 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-teal-400 dark:focus:ring-teal-400"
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

      {/* Right cluster: view toggle + group-by (list view only) */}
      {onViewChange && view && (
        <div className="ml-auto flex items-center gap-1.5">
          <div className="flex items-center gap-1" role="group" aria-label="View mode">
            <button
              type="button"
              onClick={() => onViewChange("board")}
              aria-pressed={view === "board"}
              className={view === "board" ? toggleActive : toggleIdle}
            >
              ▦ Board
            </button>
            <button
              type="button"
              onClick={() => onViewChange("list")}
              aria-pressed={view === "list"}
              className={view === "list" ? toggleActive : toggleIdle}
            >
              ☰ List
            </button>
          </div>
          {view === "list" && onGroupByChange && groupBy && (
            <select
              value={groupBy}
              onChange={(e) => onGroupByChange(e.target.value as GroupBy)}
              aria-label="Group tickets by"
              className={selectClass}
            >
              <option value="none">No grouping (all)</option>
              <option value="project">Project</option>
              <option value="assignee">Person (assignee)</option>
            </select>
          )}
        </div>
      )}
    </div>
  );
}
