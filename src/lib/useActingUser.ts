"use client";

// Acting-as user — the identity used for comments/attachments.
// Persisted in localStorage so it survives navigation between the board
// page and the dedicated ticket pages (/tickets/[id]).

import { useCallback, useEffect, useState } from "react";
import type { User } from "./types";

const ACTING_KEY = "ticketbox_acting_user";

export const FALLBACK_USER: User = {
  id: "u1",
  name: "Pungki",
  role: "Project Manager",
  avatarColor: "#1F4E5F",
};

function readStoredActingUser(): string | null {
  try {
    return window.localStorage.getItem(ACTING_KEY);
  } catch {
    /* private mode — fall back to the first user */
    return null;
  }
}

export function useActingUser(users: User[]) {
  const [actingId, setActingId] = useState<string | null>(null);

  useEffect(() => {
    // Client-only preference: read after mount (window is undefined during SSR).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActingId(readStoredActingUser());
  }, []);

  const changeActingUser = useCallback((id: string) => {
    setActingId(id);
    try {
      window.localStorage.setItem(ACTING_KEY, id);
    } catch {
      /* ignore */
    }
  }, []);

  const currentUser: User =
    users.find((u) => u.id === actingId) ?? users[0] ?? FALLBACK_USER;

  return { currentUser, changeActingUser };
}
