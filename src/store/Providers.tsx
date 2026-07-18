// src/store/Providers.tsx
"use client";

import { useEffect, useRef } from "react";
import { Provider } from "react-redux";
import { makeStore } from "./store";
import { hydrateFromCache, fetchTasksPage } from "./tasksSlice";
import { cacheTasksPage, readCachedTasksPage } from "@/lib/taskCache";
import { useTaskFeed } from "@/hooks/useTaskFeed";
import { useAppDispatch, useAppSelector } from "./hooks";

function Bootstrap({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const tasksState = useAppSelector((s) => s.tasks);
  useTaskFeed();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const cached = await readCachedTasksPage();
      if (cached && !cancelled) {
        dispatch(
          hydrateFromCache({
            tasks: cached.tasks,
            page: cached.page,
            pageSize: cached.pageSize,
            total: cached.total,
          })
        );
      }
      dispatch(fetchTasksPage({ page: cached?.page ?? 1, pageSize: cached?.pageSize ?? 20 }));
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Write back to cache whenever fresh data lands (skip during loading or stale hydration).
  const lastCachedIdsRef = useRef<string>("");
  useEffect(() => {
    if (tasksState.loading || tasksState.isStale) return;
    const ids = tasksState.ids as string[];
    const signature = `${tasksState.page}:${ids.join(",")}`;
    if (signature === lastCachedIdsRef.current) return;
    lastCachedIdsRef.current = signature;
    const tasks = ids.map((id) => tasksState.entities[id]!);
    cacheTasksPage({ tasks, page: tasksState.page, pageSize: tasksState.pageSize, total: tasksState.total });
  }, [tasksState]);

  return <>{children}</>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  // useRef with null + non-null assertion avoids TypeScript narrowing issues with
  // the `useRef<T>()` overload, where .current stays typed as T | undefined even
  // after an if-guard assignment.
  const storeRef = useRef<ReturnType<typeof makeStore> | null>(null);
  if (!storeRef.current) {
    storeRef.current = makeStore();
  }
  return (
    <Provider store={storeRef.current}>
      <Bootstrap>{children}</Bootstrap>
    </Provider>
  );
}
