"use client";

// ListView — the same data, a second method: flat list or grouped by
// project / assignee ("see data with both methods, grouping with the filter
// or in all"). Shares the board's filters (receives pre-filtered `tickets`)
// and opens the same ticket detail on row click.

import { useMemo, useState } from "react";
import type { AppData } from "@/lib/store";
import { projectById, statesSorted, userById } from "@/lib/store";
import type { Ticket } from "@/lib/types";
import { PriorityBadge } from "@/components/PriorityBadge";
import { UserChip } from "@/components/UserChip";

type GroupBy = "none" | "project" | "assignee";

export interface ListViewProps {
  data: AppData;
  tickets: Ticket[]; // already filtered by the shared BoardToolbar filters
  onOpenTicket: (ticketId: string) => void;
}

interface Group {
  key: string;
  label: string;
  items: Ticket[];
}

export function ListView({ data, tickets, onOpenTicket }: ListViewProps) {
  const [groupBy, setGroupBy] = useState<GroupBy>("project");

  const stateLabels = useMemo(() => {
    const map: Record<string, string> = {};
    for (const s of statesSorted(data)) map[s.id] = s.label;
    return map;
  }, [data]);

  const sorted = useMemo(
    () => [...tickets].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [tickets],
  );

  const groups = useMemo<Group[]>(() => {
    if (groupBy === "none") {
      return [{ key: "all", label: "All tickets", items: sorted }];
    }
    if (groupBy === "project") {
      return data.projects.map((p) => ({
        key: p.id,
        label: `${p.key} · ${p.name}`,
        items: sorted.filter((t) => t.projectId === p.id),
      }));
    }
    const perUser: Group[] = data.users.map((u) => ({
      key: u.id,
      label: u.name,
      items: sorted.filter((t) => t.assigneeId === u.id),
    }));
    return [
      ...perUser,
      {
        key: "unassigned",
        label: "Unassigned",
        items: sorted.filter((t) => !t.assigneeId),
      },
    ];
  }, [groupBy, data, sorted]);

  return (
    <div className="space-y-4">
      {/* Group-by control + total */}
      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
        <label htmlFor="list-groupby">Group by</label>
        <select
          id="list-groupby"
          value={groupBy}
          onChange={(e) => setGroupBy(e.target.value as GroupBy)}
          className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs font-medium text-gray-700 focus:border-[#1F4E5F] focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
        >
          <option value="none">No grouping (all)</option>
          <option value="project">Project</option>
          <option value="assignee">Person (assignee)</option>
        </select>
        <span className="ml-auto">
          {sorted.length} ticket{sorted.length === 1 ? "" : "s"}
        </span>
      </div>

      {groups.map((g) => (
        <section key={g.key}>
          <h3 className="mb-1.5 flex items-center gap-2 px-1 text-xs font-semibold uppercase tracking-wide text-[#1F4E5F] dark:text-teal-300">
            {g.label}
            <span className="rounded-full bg-gray-200 px-1.5 py-0.5 text-[10px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
              {g.items.length}
            </span>
          </h3>
          {g.items.length === 0 ? (
            <p className="rounded-lg border border-dashed border-gray-300/70 px-3 py-2 text-xs text-gray-400 dark:border-gray-700 dark:text-gray-500">
              No tickets
            </p>
          ) : (
            <ul className="space-y-1">
              {g.items.map((t) => {
                const assignee = userById(data, t.assigneeId);
                const project = projectById(data, t.projectId);
                return (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => onOpenTicket(t.id)}
                      className="flex w-full items-center gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2 text-left transition hover:border-[#1F4E5F]/40 hover:shadow-sm dark:border-gray-800 dark:bg-gray-900 dark:hover:border-teal-400/40"
                    >
                      <span className="w-16 shrink-0 font-mono text-[10px] uppercase text-gray-400 dark:text-gray-500">
                        {t.key}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-gray-800 dark:text-gray-100">
                        {t.title}
                      </span>
                      <span className="hidden shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-600 sm:block dark:bg-gray-800 dark:text-gray-300">
                        {stateLabels[t.status] ?? t.status}
                      </span>
                      <span className="hidden shrink-0 md:block">
                        <PriorityBadge priority={t.priority} />
                      </span>
                      <span className="hidden w-28 shrink-0 truncate lg:block">
                        <UserChip user={assignee} size="sm" />
                      </span>
                      {project && groupBy !== "project" && (
                        <span className="hidden w-12 shrink-0 font-mono text-[10px] text-gray-400 xl:block dark:text-gray-500">
                          {project.key}
                        </span>
                      )}
                      <span className="hidden w-20 shrink-0 text-right text-[11px] text-gray-400 xl:block dark:text-gray-500">
                        {new Date(t.updatedAt).toLocaleDateString()}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
