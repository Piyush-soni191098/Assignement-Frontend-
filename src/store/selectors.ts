// src/store/selectors.ts
import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "./store";
import { tasksSelectors } from "./tasksSlice";
import type { Task } from "@/types/task";

const selectFilterType = (state: RootState) => state.ui.filterType;
const selectFilterStatus = (state: RootState) => state.ui.filterStatus;
const selectSearch = (state: RootState) => state.ui.search;
const selectSortField = (state: RootState) => state.ui.sortField;
const selectSortDir = (state: RootState) => state.ui.sortDir;

// All filter/sort logic lives here. Components read this selector, never raw state.
export const selectVisibleTasks = createSelector(
  [tasksSelectors.selectAll, selectFilterType, selectFilterStatus, selectSearch, selectSortField, selectSortDir],
  (all, filterType, filterStatus, search, sortField, sortDir): Task[] => {
    let result = all;

    if (filterType !== "all") {
      result = result.filter((t) => t.type === filterType);
    }
    if (filterStatus !== "all") {
      result = result.filter((t) => t.status === filterStatus);
    }
    if (search.trim().length > 0) {
      const q = search.trim().toLowerCase();
      result = result.filter((t) => t.title.toLowerCase().includes(q) || t.id.toLowerCase().includes(q));
    }

    return [...result].sort((a, b) => {
      const av = a[sortField] as number;
      const bv = b[sortField] as number;
      return sortDir === "asc" ? av - bv : bv - av;
    });
  }
);

export const selectSelectedTask = createSelector(
  [tasksSelectors.selectAll, (state: RootState) => state.ui.selectedTaskId],
  (all, selectedId) => (selectedId ? all.find((t) => t.id === selectedId) ?? null : null)
);

export const selectPendingUnknownIds = (state: RootState) => state.tasks.pendingUnknownIds;
