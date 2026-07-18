// src/lib/normalize.ts
import type { RawTask, Task, TaskStatus, TaskType } from "@/types/task";

// Strip separators before lookup so "in_progress", "InProgress", "inprogress" all hit the same key.
const STATUS_MAP: Record<string, TaskStatus> = {
  inprogress: "in_progress",
  todo: "todo",
  done: "done",
  qa: "in_qa",
  blocked: "blocked",
};

export function normalizeStatus(raw: string): TaskStatus {
  const collapsed = raw.trim().toLowerCase().replace(/[_\s-]/g, "");
  return STATUS_MAP[collapsed] ?? "unknown";
}

const KNOWN_TYPES: ReadonlySet<string> = new Set<TaskType>(["image", "audio", "text"]);

// Timestamps arrive as epoch-ms numbers or ISO strings. Normalize to epoch-ms.
// Fall back to 0 on bad input — Date.now() would silently corrupt sort order.
export function normalizeTimestamp(raw: number | string): number {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string") {
    const parsed = Date.parse(raw);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return 0;
}

// annotationCount sometimes arrives as a string; coerce to number, default 0 on garbage.
export function normalizeCount(raw: number | string): number {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function normalizeTask(raw: RawTask): Task {
  const status = normalizeStatus(raw.status);
  const updatedAt = normalizeTimestamp(raw.updatedAt);
  const annotationCount = normalizeCount(raw.annotationCount);
  const meta = raw.meta ?? {};

  const base = {
    id: raw.id,
    title: raw.title,
    status,
    rawStatus: raw.status,
    assignee: raw.assignee,
    annotationCount,
    updatedAt,
    meta,
  };

  if (KNOWN_TYPES.has(raw.type)) {
    return { ...base, type: raw.type as TaskType } as Task;
  }

  // Unknown type (e.g. "video"): keep the task visible, preserve raw string for debugging.
  return { ...base, type: "unknown", rawType: raw.type };
}

export function normalizeTasks(raw: RawTask[]): Task[] {
  return raw.map(normalizeTask);
}
