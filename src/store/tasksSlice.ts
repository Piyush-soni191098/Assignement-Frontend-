// src/store/tasksSlice.ts
import { createAsyncThunk, createEntityAdapter, createSlice, PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "./store";
import type { Task, TasksPage, TaskFeedEvent } from "@/types/task";
import { normalizeStatus, normalizeTasks } from "@/lib/normalize";

const tasksAdapter = createEntityAdapter<Task>();

export interface TasksMeta {
  page: number;
  pageSize: number;
  total: number;
  loading: boolean;
  error: string | null;
  pendingUnknownIds: string[]; // WS events referencing tasks not yet loaded via REST
  isStale: boolean; // true while showing cached data before fresh fetch lands
}

const initialMeta: TasksMeta = {
  page: 1,
  pageSize: 20,
  total: 0,
  loading: false,
  error: null,
  pendingUnknownIds: [],
  isStale: false,
};

const initialState = tasksAdapter.getInitialState(initialMeta);

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:4000";

export const fetchTasksPage = createAsyncThunk(
  "tasks/fetchPage",
  async (params: { page: number; pageSize?: number }) => {
    const pageSize = params.pageSize ?? 20;
    const res = await fetch(`${API_BASE}/api/tasks?page=${params.page}&pageSize=${pageSize}`);
    if (!res.ok) throw new Error(`Failed to fetch tasks: ${res.status}`);
    const data: TasksPage = await res.json();
    return data;
  }
);

// Used to backfill tasks referenced by WS events before we've loaded that page.
export const fetchTaskById = createAsyncThunk("tasks/fetchOne", async (id: string) => {
  const res = await fetch(`${API_BASE}/api/tasks/${id}`);
  if (!res.ok) throw new Error(`Failed to fetch task ${id}: ${res.status}`);
  return res.json();
});

const tasksSlice = createSlice({
  name: "tasks",
  initialState,
  reducers: {
    hydrateFromCache(state, action: PayloadAction<{ tasks: Task[]; page: number; pageSize: number; total: number }>) {
      tasksAdapter.setAll(state, action.payload.tasks);
      state.page = action.payload.page;
      state.pageSize = action.payload.pageSize;
      state.total = action.payload.total;
      state.isStale = true;
    },
    applyFeedEvent(state, action: PayloadAction<TaskFeedEvent>) {
      const event = action.payload;
      switch (event.kind) {
        case "task.updated": {
          const existing = state.entities[event.payload.id];
          if (!existing) {
            if (!state.pendingUnknownIds.includes(event.payload.id)) {
              state.pendingUnknownIds.push(event.payload.id);
            }
            return;
          }
          existing.status = normalizeStatus(event.payload.status);
          existing.rawStatus = event.payload.status;
          existing.updatedAt = event.payload.updatedAt;
          break;
        }
        case "task.assigned": {
          const existing = state.entities[event.payload.id];
          if (!existing) {
            if (!state.pendingUnknownIds.includes(event.payload.id)) {
              state.pendingUnknownIds.push(event.payload.id);
            }
            return;
          }
          existing.assignee = event.payload.assignee;
          break;
        }
        case "annotation.created": {
          const existing = state.entities[event.payload.taskId];
          if (!existing) {
            if (!state.pendingUnknownIds.includes(event.payload.taskId)) {
              state.pendingUnknownIds.push(event.payload.taskId);
            }
            return;
          }
          existing.annotationCount += 1;
          break;
        }
      }
    },
    clearPendingUnknownId(state, action: PayloadAction<string>) {
      state.pendingUnknownIds = state.pendingUnknownIds.filter((id) => id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTasksPage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTasksPage.fulfilled, (state, action) => {
        state.loading = false;
        state.isStale = false;
        const normalized = normalizeTasks(action.payload.items);
        tasksAdapter.setMany(state, normalized);
        state.page = action.payload.page;
        state.pageSize = action.payload.pageSize;
        state.total = action.payload.total;
      })
      .addCase(fetchTasksPage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? "Failed to load tasks";
      })
      .addCase(fetchTaskById.fulfilled, (state, action) => {
        const normalized = normalizeTasks([action.payload])[0];
        if (normalized) {
          tasksAdapter.upsertOne(state, normalized);
          state.pendingUnknownIds = state.pendingUnknownIds.filter((id) => id !== normalized.id);
        }
      });
  },
});

export const { hydrateFromCache, applyFeedEvent, clearPendingUnknownId } = tasksSlice.actions;
export default tasksSlice.reducer;

export const tasksSelectors = tasksAdapter.getSelectors<RootState>((state) => state.tasks);
