"use client";

import { useState } from "react";
import { useAppData } from "@/lib/useAppData";
import { useTheme } from "@/lib/useTheme";
import { Board } from "@/components/Board";
import { TicketModal } from "@/components/TicketModal";
import { NewTicketModal } from "@/components/NewTicketModal";
import { ManageModal } from "@/components/ManageModal";
import { UserChip } from "@/components/UserChip";
import type { User } from "@/lib/types";

const FALLBACK_USER: User = {
  id: "u1",
  name: "Pungki",
  role: "Project Manager",
  avatarColor: "#1F4E5F",
};

export default function Home() {
  const api = useAppData();
  const { theme, toggleTheme } = useTheme();
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [showManage, setShowManage] = useState(false);
  const [actingUserId, setActingUserId] = useState<string | null>(null);

  // Derived, not an effect: if the acting user was deleted via Manage, the find()
  // misses and we fall back to the first user automatically — no state sync needed.
  const users = api.data?.users ?? [];
  const currentUser: User =
    users.find((u) => u.id === actingUserId) ?? users[0] ?? FALLBACK_USER;

  return (
    <div className="flex min-h-screen flex-col bg-gray-100 dark:bg-gray-950">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1F4E5F] text-sm font-bold text-white">
              T
            </div>
            <div>
              <h1 className="text-base font-semibold leading-tight text-gray-900 dark:text-gray-100">TicketBox</h1>
              <p className="text-[11px] leading-tight text-gray-500 dark:text-gray-400">
                Lightweight ticketing · Jira-style prototype
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {/* Acting-as user picker (comment author) */}
            <label className="hidden items-center gap-2 text-xs text-gray-500 dark:text-gray-400 sm:flex">
              Acting as
              <select
                value={currentUser.id}
                onChange={(e) => setActingUserId(e.target.value)}
                className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs font-medium text-gray-700 focus:border-[#1F4E5F] focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                aria-label="Acting as user"
              >
                {(api.data?.users ?? []).map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </label>
            <UserChip user={currentUser} size="md" />

            <button
              onClick={() => setShowNewTicket(true)}
              className="rounded-lg bg-[#1F4E5F] px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-[#163a47]"
            >
              + New Ticket
            </button>

            <button
              onClick={toggleTheme}
              className="rounded-lg border border-gray-300 bg-white p-2 text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              aria-label="Toggle light/dark theme"
            >
              {theme === "dark" ? (
                /* sun */
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
                </svg>
              ) : (
                /* moon */
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
            </button>

            <button
              onClick={() => setShowManage(true)}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              title="Manage people, projects & progress states"
            >
              ⚙ Manage
            </button>

            <button
              onClick={() => {
                if (window.confirm("Reset the board to seed data? All changes will be lost.")) {
                  api.reset();
                  setSelectedTicketId(null);
                }
              }}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              title="Reset to seed data"
            >
              Reset
            </button>
          </div>
        </div>
      </header>

      {/* Persistence failure banner — a save that didn't save must never be silent */}
      {api.persistError && (
        <div
          role="alert"
          className="border-b border-red-200 bg-red-50 px-4 py-2 text-center text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300"
        >
          ⚠ {api.persistError}
        </div>
      )}

      {/* Board */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5">
        <Board api={api} onOpenTicket={setSelectedTicketId} />
      </main>

      <footer className="border-t border-gray-200 bg-white px-4 py-2 text-center text-[11px] text-gray-400 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-500">
        Built with agentic AI · Axrail PM test prototype · Data persists in your browser (localStorage)
      </footer>

      {/* Modals */}
      {selectedTicketId && (
        <TicketModal
          key={selectedTicketId}
          api={api}
          ticketId={selectedTicketId}
          currentUser={currentUser}
          onClose={() => setSelectedTicketId(null)}
        />
      )}
      {showNewTicket && <NewTicketModal api={api} onClose={() => setShowNewTicket(false)} />}
      {showManage && <ManageModal api={api} onClose={() => setShowManage(false)} />}
    </div>
  );
}
