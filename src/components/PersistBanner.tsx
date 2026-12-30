"use client";

// PersistBanner — warns when a save to localStorage failed (quota etc.).
// Shared by the board page and the ticket detail pages: a save that
// didn't save must never be silent.

export function PersistBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="border-b border-red-200 bg-red-50 px-4 py-2 text-center text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300"
    >
      ⚠ {message}
    </div>
  );
}
