"use client";

import { useState } from "react";
import { useAppData } from "@/lib/useAppData";
import { Board } from "@/components/Board";
import { TicketModal } from "@/components/TicketModal";
import { NewTicketModal } from "@/components/NewTicketModal";
import { UserChip } from "@/components/UserChip";
import type { User } from "@/lib/types";

export default function Home() {
  const api = useAppData();
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string>("u1");

  const currentUser: User =
    api.data?.users.find((u) => u.id === currentUserId) ?? api.data?.users[0] ?? {
      id: "u1",
      name: "Pungki",
      avatarColor: "#1F4E5F",
    };

  return (
    <div className="flex min-h-screen flex-col bg-gray-100">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1F4E5F] text-sm font-bold text-white">
              T
            </div>
            <div>
              <h1 className="text-base font-semibold leading-tight text-gray-900">TicketBox</h1>
              <p className="text-[11px] leading-tight text-gray-500">
                Lightweight ticketing · Jira-style prototype
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Acting-as user picker (comment author) */}
            <label className="hidden items-center gap-2 text-xs text-gray-500 sm:flex">
              Acting as
              <select
                value={currentUserId}
                onChange={(e) => setCurrentUserId(e.target.value)}
                className="rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs font-medium text-gray-700 focus:border-[#1F4E5F] focus:outline-none"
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
              onClick={() => {
                if (window.confirm("Reset the board to seed data? All changes will be lost.")) {
                  api.reset();
                  setSelectedTicketId(null);
                }
              }}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-600 transition hover:bg-gray-50"
              title="Reset to seed data"
            >
              Reset
            </button>
          </div>
        </div>
      </header>

      {/* Board */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5">
        <Board api={api} onOpenTicket={setSelectedTicketId} />
      </main>

      <footer className="border-t border-gray-200 bg-white px-4 py-2 text-center text-[11px] text-gray-400">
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
    </div>
  );
}
