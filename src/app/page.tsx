"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppData } from "@/lib/useAppData";
import { useTheme } from "@/lib/useTheme";
import { useActingUser } from "@/lib/useActingUser";
import { Board } from "@/components/Board";
import { NewTicketModal } from "@/components/NewTicketModal";
import { ManageModal } from "@/components/ManageModal";
import { UserChip } from "@/components/UserChip";
import { ThemeToggle } from "@/components/ThemeToggle";
import { PersistBanner } from "@/components/PersistBanner";

export default function Home() {
  const api = useAppData();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const users = api.data?.users ?? [];
  const { currentUser, changeActingUser } = useActingUser(users);
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [showManage, setShowManage] = useState(false);

  // Ticket detail is a dedicated page now (30 Dec stakeholder feedback):
  // card/row clicks navigate to /tickets/[id] instead of opening a modal.
  const openTicket = (ticketId: string) => router.push(`/tickets/${ticketId}`);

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
              <h1 className="text-base font-semibold leading-tight text-gray-900 dark:text-gray-100">
                TicketBox
              </h1>
              <p className="text-[11px] leading-tight text-gray-500 dark:text-gray-400">
                Lightweight ticketing · Jira-style prototype
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {/* Acting-as user picker (comment author) — persisted across pages */}
            <label className="hidden items-center gap-2 text-xs text-gray-500 dark:text-gray-400 sm:flex">
              Acting as
              <select
                value={currentUser.id}
                onChange={(e) => changeActingUser(e.target.value)}
                className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs font-medium text-gray-700 focus:border-[#1F4E5F] focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                aria-label="Acting as user"
              >
                {users.map((u) => (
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

            <ThemeToggle theme={theme} onToggle={toggleTheme} />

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
      <PersistBanner message={api.persistError} />

      {/* Board */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5">
        <Board api={api} onOpenTicket={openTicket} />
      </main>

      <footer className="border-t border-gray-200 bg-white px-4 py-2 text-center text-[11px] text-gray-400 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-500">
        Built with agentic AI · Axrail PM test prototype · Data persists in your browser (localStorage)
      </footer>

      {/* Modals (create + manage; ticket detail is a page now) */}
      {showNewTicket && <NewTicketModal api={api} onClose={() => setShowNewTicket(false)} />}
      {showManage && <ManageModal api={api} onClose={() => setShowManage(false)} />}
    </div>
  );
}
