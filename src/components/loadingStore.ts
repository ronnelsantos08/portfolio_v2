import { useSyncExternalStore } from "react";

// A tiny shared store so the Preloader, the 3D head and the Hero can talk to each other.
export type TaskId = "page" | "fonts" | "images" | "model";

// How much each task counts toward the total (the 3D model is by far the heaviest)
const WEIGHT: Record<TaskId, number> = { page: 0.08, fonts: 0.07, images: 0.1, model: 0.75 };

export type LoadingSnapshot = Record<TaskId, number> & {
  value: number; // 0..1 overall
  loaded: number; // model bytes downloaded
  totalBytes: number; // model size in bytes (0 if unknown)
};

const tasks: Record<TaskId, number> = { page: 0, fonts: 0, images: 0, model: 0 };
let loaded = 0;
let totalBytes = 0;
let open = false; // the site has been revealed
let registered = false; // a Preloader exists in the app
const listeners = new Set<() => void>();

function build(): LoadingSnapshot {
  let value = 0;
  (Object.keys(WEIGHT) as TaskId[]).forEach((k) => {
    value += WEIGHT[k] * tasks[k];
  });
  return { ...tasks, value, loaded, totalBytes };
}

const INITIAL = build();
let snapshot: LoadingSnapshot = INITIAL;

function emit() {
  snapshot = build();
  listeners.forEach((l) => l());
}

export function setTask(id: TaskId, v: number) {
  const next = Math.min(1, Math.max(0, v));
  if (next <= tasks[id]) return; // progress only moves forward
  tasks[id] = next;
  emit();
}
export const finishTask = (id: TaskId) => setTask(id, 1);

export function setModelBytes(l: number, t: number) {
  loaded = l;
  totalBytes = t;
  emit();
}

export function openSite() {
  open = true;
  emit();
}
export function registerPreloader() {
  registered = true;
}

export const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};
export const getSnapshot = () => snapshot;

export function useLoading() {
  return useSyncExternalStore(subscribe, getSnapshot, () => INITIAL);
}

// True once the preloader has opened (or if the app has no preloader at all).
export function useSiteReady() {
  return useSyncExternalStore(
    subscribe,
    () => open || !registered,
    () => false
  );
}
