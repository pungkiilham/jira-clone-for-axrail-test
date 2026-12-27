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
  createTicket: (input: NewTicket) => void;
  updateTicket: (ticketId: string, patch: TicketUpdate) => void;
  deleteTicket: (ticketId: string) => void;
  moveTicket: (ticketId: string, status: string) => void;
  addComment: (ticketId: string, authorId: string, body: string) => void;
  addUser: (name: string, role: string) => void;
  addProject: (name: string) => void;
  addState: (label: string) => void;
  removeUser: (userId: string) => void;
  removeProject: (projectId: string) => void;
  removeState: (stateId: string) => void;
  addAttachment: (ticketId: string, authorId: string, fileName: string, size: number, dataUrl: string) => void;
  removeAttachment: (attachmentId: string) => void;
  reset: () => void;
}

export function useAppData(): AppDataApi {
  const [data, setData] = useState<AppData | null>(null);

  useEffect(() => {
    setData(store.loadData());
  }, []);

  const mutate = useCallback((fn: (d: AppData) => AppData) => {
    setData((prev) => (prev ? fn(prev) : prev));
  }, []);

  // Persist after every committed change — side effect stays out of the state updater (QA W1 minor #1)
  useEffect(() => {
    if (data) store.saveData(data);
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
    (ticketId: string, authorId: string, body: string) =>
      mutate((d) => store.addCommentIn(d, ticketId, authorId, body)),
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
    (ticketId: string, authorId: string, fileName: string, size: number, dataUrl: string) =>
      mutate((d) => store.addAttachmentIn(d, { ticketId, authorId, fileName, size, dataUrl })),
    [mutate],
  );
  const removeAttachment = useCallback(
    (attachmentId: string) => mutate((d) => store.removeAttachmentIn(d, attachmentId)),
    [mutate],
  );
  const reset = useCallback(() => setData(store.resetData()), []);

  return { data, createTicket, updateTicket, deleteTicket, moveTicket, addComment, addUser, addProject, addState, removeUser, removeProject, removeState, addAttachment, removeAttachment, reset };
}
