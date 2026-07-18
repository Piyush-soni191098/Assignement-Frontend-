// src/types/task.ts

// Canonical status. The mock sends "in_progress", "InProgress", "done", "QA", "todo", "BLOCKED".
export type TaskStatus = "todo" | "in_progress" | "in_qa" | "blocked" | "done" | "unknown";

// Known task kinds. Discriminated union so each variant can carry type-specific fields later.
export type TaskType = "image" | "audio" | "text";

export interface Assignee {
  id: string;
  name: string;
}

interface BaseTask {
  id: string;
  title: string;
  status: TaskStatus;
  rawStatus: string; // original server value, kept for debugging
  assignee: Assignee | null;
  annotationCount: number;
  updatedAt: number; // always epoch ms after normalization
  meta: Record<string, unknown>;
}

export interface ImageTask extends BaseTask { type: "image" }
export interface AudioTask extends BaseTask { type: "audio" }
export interface TextTask extends BaseTask { type: "text" }
export interface UnknownTypeTask extends BaseTask { type: "unknown"; rawType: string }

export type Task = ImageTask | AudioTask | TextTask | UnknownTypeTask;

// Loose "before normalization" shape — matches the wire format.
export interface RawTask {
  id: string;
  title: string;
  type: string;
  status: string;
  assignee: { id: string; name: string } | null;
  annotationCount: number | string;
  updatedAt: number | string;
  meta?: Record<string, unknown>;
}

export interface TasksPage {
  page: number;
  pageSize: number;
  total: number;
  items: RawTask[];
}

export interface TaskUpdatedEvent {
  kind: "task.updated";
  payload: { id: string; status: string; updatedAt: number };
}
export interface TaskAssignedEvent {
  kind: "task.assigned";
  payload: { id: string; assignee: { id: string; name: string } | null };
}
export interface AnnotationCreatedEvent {
  kind: "annotation.created";
  payload: { taskId: string; by: string; at: number };
}
export type TaskFeedEvent = TaskUpdatedEvent | TaskAssignedEvent | AnnotationCreatedEvent;
