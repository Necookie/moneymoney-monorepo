import { useSyncExternalStore } from 'react';

export interface Toast {
  id: number;
  message: string;
  action?: { label: string; run: () => void | Promise<void> };
}

/** Long enough to read and reach the action. */
const VISIBLE_MS = 6000;

let current: Toast | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let nextId = 1;
const listeners = new Set<() => void>();

function set(toast: Toast | null) {
  current = toast;
  listeners.forEach((l) => l());
}

export function hideToast(): void {
  if (timer) clearTimeout(timer);
  timer = null;
  set(null);
}

/** Short message above the navigation bar; a new one replaces the one showing. */
export function showToast(toast: Omit<Toast, 'id'>): void {
  if (timer) clearTimeout(timer);
  set({ ...toast, id: nextId++ });
  timer = setTimeout(hideToast, VISIBLE_MS);
}

export function useToast(): Toast | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
  );
}
