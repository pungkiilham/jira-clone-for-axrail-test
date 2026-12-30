"use client";

// Shared data store — THE single source of truth for every page (/ and
// /tickets/[id]). Components receive an AppDataApi; they never instantiate
// their own store.
//
// Why an external store (module singleton + useSyncExternalStore) instead of
// per-component useState: Next.js instant navigation keeps the previous route
// mounted (hidden) while the new route is shown. Per-page hook instances each
// held their own copy of the data, and a kept-alive board could overwrite
// localStorage with a stale snapshot when it re-activated — found by E2E as
// "status reverts to backlog after Back to board" (30 Dec). One shared state
// per window + a single commit path means every page always sees fresh data
// and storage has exactly one writer.

import { useEffect, useSyncExternalStore } from "react";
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

// ---------- module-level store (one instance per browser window) ----------

let state: AppData | null = null;
let persistError: string | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

// The only path that writes to storage — one writer, always the latest state.
function commit(next: AppData) {
  state = next;
  const res = store.saveData(next);
  persistError = res.ok ? null : res.message;
  emit();
}

// Idempotent: first mount per window loads from localStorage; kept-alive
// routes and later pages reuse the same state.
function hydrate() {
  if (state !== null) return;
  state = store.loadData();
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getState = () => state;
const getError = () => persistError;
const getServerState = () => null; // SSR renders the loading state; the client fills in after mount

// Stable action identities — they operate on the shared state, never on props.
const actions: Omit<AppDataApi, "data" | "persistError"> = {
  createTicket: (input) => {
    if (state) commit(store.createTicketIn(state, input));
  },
  updateTicket: (ticketId, patch) => {
    if (state) commit(store.updateTicketIn(state, ticketId, patch));
  },
  deleteTicket: (ticketId) => {
    if (state) commit(store.deleteTicketIn(state, ticketId));
  },
  moveTicket: (ticketId, status) => {
    if (state) commit(store.moveTicketToStatus(state, ticketId, status));
  },
  addComment: (ticketId, authorId, authorName, body) => {
    if (state) commit(store.addCommentIn(state, ticketId, authorId, authorName, body));
  },
  addUser: (name, role) => {
    if (state) commit(store.addUserIn(state, name, role));
  },
  addProject: (name) => {
    if (state) commit(store.addProjectIn(state, name));
  },
  addState: (label) => {
    if (state) commit(store.addStateIn(state, label));
  },
  removeUser: (userId) => {
    if (state) commit(store.removeUserIn(state, userId));
  },
  removeProject: (projectId) => {
    if (state) commit(store.removeProjectIn(state, projectId));
  },
  removeState: (stateId) => {
    if (state) commit(store.removeStateIn(state, stateId));
  },
  addAttachment: (ticketId, authorId, authorName, fileName, size, dataUrl) => {
    if (state) commit(store.addAttachmentIn(state, { ticketId, authorId, authorName, fileName, size, dataUrl }));
  },
  removeAttachment: (attachmentId) => {
    if (state) commit(store.removeAttachmentIn(state, attachmentId));
  },
  reset: () => commit(store.resetData()),
};

export function useAppData(): AppDataApi {
  // Hydrate once per window. localStorage is client-only, so this runs after mount.
  useEffect(() => {
    hydrate();
  }, []);

  const data = useSyncExternalStore(subscribe, getState, getServerState);
  const error = useSyncExternalStore(subscribe, getError, getServerState);

  return { data, persistError: error, ...actions };
}
