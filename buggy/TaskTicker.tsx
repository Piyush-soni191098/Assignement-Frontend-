// buggy/TaskTicker.tsx (fixed — see DECISIONS.md for bug-by-bug explanation)
import React, { useEffect, useState } from "react";

type Task = { id: string; title: string; updatedAt: number };

export function TaskTicker({ apiBase }: { apiBase: string }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  // (A) keep a running clock for "x seconds ago"
  useEffect(() => {
    const id = setInterval(() => {
      // FIX: functional update instead of capturing stale `tick` from the
      // effect's closure. The original always set tick to 1 every second.
      setTick((t) => t + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // (B) refetch whenever selection changes
  useEffect(() => {
    // FIX: guard against the initial null selection, which previously fetched
    // `${apiBase}/api/tasks/null` on mount.
    if (!selectedId) return;

    // FIX: abort stale requests so a slow response for a previously-selected
    // task can't land after a newer selection and clobber current state.
    const controller = new AbortController();

    fetch(`${apiBase}/api/tasks/${selectedId}`, { signal: controller.signal })
      .then((r) => r.json())
      .then((t: Task) => {
        setTasks((prev) => {
          // FIX: don't mutate state in place (`prev.push`) and don't add a
          // duplicate row if the same task is selected again — replace it if
          // present, otherwise append, always returning a new array.
          const exists = prev.some((p) => p.id === t.id);
          return exists ? prev.map((p) => (p.id === t.id ? t : p)) : [...prev, t];
        });
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          // In a real app: surface this to the user instead of swallowing it.
          console.error("Failed to load task", err);
        }
      });

    return () => controller.abort();
  }, [apiBase, selectedId]);

  // (C) newest first
  // FIX: `Array.prototype.sort` mutates in place. Sorting `tasks` directly
  // during render mutated component state as a side effect of rendering.
  // Copy the array before sorting.
  const sorted = [...tasks].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <ul>
      {sorted.map((t) => (
        // FIX: key by stable task id, not array index. With index keys,
        // reordering on every tick (sort by updatedAt) scrambles React's
        // reconciliation and can attach the wrong click handler to a row.
        <li key={t.id} onClick={() => setSelectedId(t.id)}>
          {t.title} (updated {Math.floor((Date.now() - t.updatedAt) / 1000)}s ago)
        </li>
      ))}
    </ul>
  );
}
