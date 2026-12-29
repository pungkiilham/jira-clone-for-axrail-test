"use client";

// Shared data hook — THE contract between Board (Dev A) and Modals (Dev B).
// Single source of truth: the page calls this hook ONCE and passes data + handlers down.
// Modals never instantiate their own store instance.

import { useCallback, useEffect, useState } from "react";
import type { AppData } from "./store";
import * as store from "./store";
import type { NewTicket, TicketUpdate } from "./types";

export interface AppDataApi {
  data: AppData | null; // null until hydrated on the client
  persistError: string | null; // set when a localStorage save fails (quota) — the UI must surface it
  createTicket: (input: NewTicket) => void;
  updateTicket: (ticketId: string, patch: TicketUpdate) => void;
  deleteTicket: (ticketId: string) => void;
  moveTicket: (ticketId: string, status: string) => void;
  addComment: (ticketId: string, authorId: string, authorName: string, body: string) => void;
  addUser: (name: string, role: string) => void;
  addProject: (name: string) => void;
  addState: (label: string) => void;
  removeUser: (userId: string) => void;
  removeProject: (projectId: string) => void;
  removeState: (stateId: string) => void;
  addAttachment: (ticketId: string, authorId: string, authorName: string, fileName: string, size: number, dataUrl: string) => void;
  removeAttachment: (attachmentId: string) => void;
  reset: () => void;
}

export function useAppData(): AppDataApi {
  const [data, setData] = useState<AppData | null>(null);
  const [persistError, setPersistError] = useState<string | null>(null);

  useEffect(() => {
    // Client-only hydration: window/localStorage don't exist during SSR; the server
    // renders the Loading state and the client fills in after mount (standard Next.js
    // pattern — no alternative without an external-store subscription).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setData(store.loadData());
  }, []);

  const mutate = useCallback((fn: (d: AppData) => AppData) => {
    setData((prev) => (prev ? fn(prev) : prev));
  }, []);

  // Persist after every committed change and surface failures (GPT review 4.1:
  // silent save failures are dangerous — the UI shows a banner via persistError).
  // Persistence is inherently effect-driven (state → storage); this runs once per
  // data change, never in a render loop.
  useEffect(() => {
    if (!data) return;
    const res = store.saveData(data);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPersistError(res.ok ? null : res.message);
  }, [data]);

  const createTicket = useCallback(
    (input: NewTicket) => mutate((d) => store.createTicketIn(d, input)),
    [mutate],
  );
  const updateTicket = useCallback(
    (ticketId: string, patch: TicketUpdate) => mutate((d) => store.updateTicketIn(d, ticketId, patch)),
    [mutate],
  );
  const deleteTicket = useCallback(
    (ticketId: string) => mutate((d) => store.deleteTicketIn(d, ticketId)),
    [mutate],
  );
  const moveTicket = useCallback(
    (ticketId: string, status: string) => mutate((d) => store.moveTicketToStatus(d, ticketId, status)),
    [mutate],
  );
  const addComment = useCallback(
    (ticketId: string, authorId: string, authorName: string, body: string) =>
      mutate((d) => store.addCommentIn(d, ticketId, authorId, authorName, body)),
    [mutate],
  );
  const addUser = useCallback(
    (name: string, role: string) => mutate((d) => store.addUserIn(d, name, role)),
    [mutate],
  );
  const addProject = useCallback(
    (name: string) => mutate((d) => store.addProjectIn(d, name)),
    [mutate],
  );
  const addState = useCallback(
    (label: string) => mutate((d) => store.addStateIn(d, label)),
    [mutate],
  );
  const removeUser = useCallback(
    (userId: string) => mutate((d) => store.removeUserIn(d, userId)),
    [mutate],
  );
  const removeProject = useCallback(
    (projectId: string) => mutate((d) => store.removeProjectIn(d, projectId)),
    [mutate],
  );
  const removeState = useCallback(
    (stateId: string) => mutate((d) => store.removeStateIn(d, stateId)),
    [mutate],
  );
  const addAttachment = useCallback(
    (ticketId: string, authorId: string, authorName: string, fileName: string, size: number, dataUrl: string) =>
      mutate((d) => store.addAttachmentIn(d, { ticketId, authorId, authorName, fileName, size, dataUrl })),
    [mutate],
  );
  const removeAttachment = useCallback(
    (attachmentId: string) => mutate((d) => store.removeAttachmentIn(d, attachmentId)),
    [mutate],
  );
  const reset = useCallback(() => setData(store.resetData()), []);

  return { data, persistError, createTicket, updateTicket, deleteTicket, moveTicket, addComment, addUser, addProject, addState, removeUser, removeProject, removeState, addAttachment, removeAttachment, reset };
}
