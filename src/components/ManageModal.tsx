"use client";

// ManageModal — add people (with roles), projects, and progress states at runtime.
// All mutations go through AppDataApi (single source of truth); the store helpers
// (addUserIn / addProjectIn / addStateIn) own IDs, auto-keys, colors, and ordering.

import { useState, type FormEvent } from "react";
import type { AppDataApi } from "@/lib/useAppData";
import { statesSorted } from "@/lib/store";
import { Modal } from "@/components/Modal";
import { UserChip } from "@/components/UserChip";

export interface ManageModalProps {
  api: AppDataApi;
  onClose: () => void;
}

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:border-[#1F4E5F] focus:outline-none focus:ring-1 focus:ring-[#1F4E5F] dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:focus:border-teal-400 dark:focus:ring-teal-400";
const labelClass = "text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400";
const addBtnClass =
  "shrink-0 rounded-lg bg-[#1F4E5F] px-3 py-2 text-sm font-medium text-white transition hover:bg-[#19404E] disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-[#2a6a80]";
const rowClass =
  "flex items-center gap-2 rounded-lg border border-gray-100 bg-gray-50 px-3 py-1.5 dark:border-gray-800 dark:bg-gray-800/60";

export function ManageModal({ api, onClose }: ManageModalProps) {
  const data = api.data;

  const [personName, setPersonName] = useState("");
  const [personRole, setPersonRole] = useState("");
  const [projectName, setProjectName] = useState("");
  const [stateLabel, setStateLabel] = useState("");

  function submitPerson(e: FormEvent) {
    e.preventDefault();
    if (!personName.trim()) return;
    api.addUser(personName, personRole);
    setPersonName("");
    setPersonRole("");
  }

  function submitProject(e: FormEvent) {
    e.preventDefault();
    if (!projectName.trim()) return;
    api.addProject(projectName);
    setProjectName("");
  }

  function submitState(e: FormEvent) {
    e.preventDefault();
    if (!stateLabel.trim()) return;
    api.addState(stateLabel);
    setStateLabel("");
  }

  return (
    <Modal title="Manage — people · projects · states" onClose={onClose}>
      {!data ? (
        <p className="text-sm text-gray-400 dark:text-gray-500">Loading…</p>
      ) : (
        <div className="space-y-6">
          {/* ---------- People ---------- */}
          <section>
            <h3 className={labelClass}>People ({data.users.length})</h3>
            <ul className="mt-2 space-y-1.5">
              {data.users.map((u) => (
                <li key={u.id} className={`${rowClass} justify-between`}>
                  <UserChip user={u} />
                  <span className="text-xs text-gray-500 dark:text-gray-400">{u.role}</span>
                </li>
              ))}
            </ul>
            <form onSubmit={submitPerson} className="mt-2 flex gap-2">
              <input
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                placeholder="Name"
                aria-label="New person name"
                className={inputClass}
              />
              <input
                value={personRole}
                onChange={(e) => setPersonRole(e.target.value)}
                placeholder="Role (e.g. Developer)"
                aria-label="New person role"
                className={inputClass}
              />
              <button type="submit" disabled={!personName.trim()} className={addBtnClass}>
                Add
              </button>
            </form>
          </section>

          {/* ---------- Projects ---------- */}
          <section>
            <h3 className={labelClass}>Projects ({data.projects.length})</h3>
            <ul className="mt-2 space-y-1.5">
              {data.projects.map((p) => (
                <li key={p.id} className={rowClass}>
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: p.color }}
                  />
                  <span className="font-mono text-[10px] font-semibold text-gray-500 dark:text-gray-400">
                    {p.key}
                  </span>
                  <span className="text-sm text-gray-700 dark:text-gray-200">{p.name}</span>
                </li>
              ))}
            </ul>
            <form onSubmit={submitProject} className="mt-2 flex gap-2">
              <input
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="Project name — key auto-generated (e.g. “Mobile Checkout” → MC)"
                aria-label="New project name"
                className={inputClass}
              />
              <button type="submit" disabled={!projectName.trim()} className={addBtnClass}>
                Add
              </button>
            </form>
          </section>

          {/* ---------- Progress states ---------- */}
          <section>
            <h3 className={labelClass}>
              Progress states ({data.states.length}) — board columns, in order
            </h3>
            <ol className="mt-2 space-y-1.5">
              {statesSorted(data).map((s, i) => (
                <li key={s.id} className={rowClass}>
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gray-200 text-[10px] font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                    {i + 1}
                  </span>
                  <span className="text-sm text-gray-700 dark:text-gray-200">{s.label}</span>
                  <span className="ml-auto font-mono text-[10px] text-gray-400 dark:text-gray-500">
                    {s.id}
                  </span>
                </li>
              ))}
            </ol>
            <form onSubmit={submitState} className="mt-2 flex gap-2">
              <input
                value={stateLabel}
                onChange={(e) => setStateLabel(e.target.value)}
                placeholder="New state (e.g. “In Review”) — added as the last column"
                aria-label="New state label"
                className={inputClass}
              />
              <button type="submit" disabled={!stateLabel.trim()} className={addBtnClass}>
                Add
              </button>
            </form>
          </section>

          <p className="text-[11px] text-gray-400 dark:text-gray-500">
            Everything saves to your browser instantly (localStorage). The header&rsquo;s Reset
            button restores the original seed data.
          </p>
        </div>
      )}
    </Modal>
  );
}
