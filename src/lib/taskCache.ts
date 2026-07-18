// src/lib/taskCache.ts
import localforage from "localforage";
import type { Task } from "@/types/task";

const store = localforage.createInstance({
  name: "annotation-console",
  storeName: "task_cache",
});

const KEY = "tasks:lastPage";

export interface CachedTasksPayload {
  tasks: Task[];
  page: number;
  pageSize: number;
  total: number;
  cachedAt: number;
}

/**
 * Fire-and-forget write. localforage's IndexedDB writes are already async and
 * off the main render path; we additionally don't await this from callers so
 * a large write never blocks a UI update.
 */
export function cacheTasksPage(payload: Omit<CachedTasksPayload, "cachedAt">): void {
  const record: CachedTasksPayload = { ...payload, cachedAt: Date.now() };
  void store.setItem(KEY, record).catch(() => {
    // Caching is a nice-to-have; failure to write should never break the app.
  });
}

export async function readCachedTasksPage(): Promise<CachedTasksPayload | null> {
  try {
    return await store.getItem<CachedTasksPayload>(KEY);
  } catch {
    return null;
  }
}
