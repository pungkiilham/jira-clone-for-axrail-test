"use client";

// /tickets/[id] — dedicated ticket detail page.
// Stakeholder feedback (30 Dec): open a ticket as a page, not a popup modal —
// deep-linkable URLs, real browser history, and room for the comments and
// attachments sections.

import { Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAppData, type AppDataApi } from "@/lib/useAppData";
import { useTheme } from "@/lib/useTheme";
import { useActingUser } from "@/lib/useActingUser";
import { TicketDetail } from "@/components/TicketDetail";
import { PersistBanner } from "@/components/PersistBanner";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UserChip } from "@/components/UserChip";
import type { User } from "@/lib/types";

// The ticket card area — the only piece that reads the URL (/tickets/[id]).
// Kept as a small leaf so the Suspense boundary sits right on the hook call
// (cacheComponents prerender rule); the header/footer stay in the static shell.
// The store is a shared module singleton — every page sees the same fresh data.
function TicketArea({ api, currentUser }: { api: AppDataApi; currentUser: User }) {
  const params = useParams(); // URL data — needs the Suspense boundary above
  const router = useRouter();

  const rawId = params?.id;
  const ticketId = Array.isArray(rawId) ? rawId[0] : rawId ?? "";
  if (!ticketId) return null;

  return (
    <TicketDetail
      api={api}
      ticketId={ticketId}
      currentUser={currentUser}
      onClose={() => router.push("/")}
    />
  );
}

export default function TicketPage() {
  const router = useRouter(); // header back button; TicketArea has its own for onClose
  const api = useAppData();
  const { theme, toggleTheme } = useTheme();
  const users = api.data?.users ?? [];
  const { currentUser } = useActingUser(users);

  return (
    <div className="flex min-h-screen flex-col bg-gray-100 dark:bg-gray-950">
      {/* Header: back + brand + acting-as identity + theme */}
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.push("/")}
              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
            >
              ← Back to board
            </button>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1F4E5F] text-sm font-bold text-white">
                T
              </div>
              <div>
                <h1 className="text-base font-semibold leading-tight text-gray-900 dark:text-gray-100">
                  TicketBox
                </h1>
                <p className="text-[11px] leading-tight text-gray-500 dark:text-gray-400">
                  Ticket detail
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <UserChip user={currentUser} size="md" />
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
          </div>
        </div>
      </header>

      <PersistBanner message={api.persistError} />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-5">
        <Suspense
          fallback={
            <div className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500 shadow-sm dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
              Loading ticket…
            </div>
          }
        >
          <TicketArea api={api} currentUser={currentUser} />
        </Suspense>
      </main>

      <footer className="border-t border-gray-200 bg-white px-4 py-2 text-center text-[11px] text-gray-400 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-500">
        Built with agentic AI · Axrail PM test prototype · Data persists in your browser (localStorage)
      </footer>
    </div>
  );
}
