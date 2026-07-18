// src/store/uiSlice.ts
import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import type { TaskStatus, TaskType } from "@/types/task";

export type SortField = "updatedAt" | "annotationCount";

interface UiState {
  filterType: TaskType | "all" | "unknown";
  filterStatus: TaskStatus | "all";
  search: string;
  sortField: SortField;
  sortDir: "asc" | "desc";
  selectedTaskId: string | null;
}

const initialState: UiState = {
  filterType: "all",
  filterStatus: "all",
  search: "",
  sortField: "updatedAt",
  sortDir: "desc",
  selectedTaskId: null,
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setFilterType(state, action: PayloadAction<UiState["filterType"]>) {
      state.filterType = action.payload;
    },
    setFilterStatus(state, action: PayloadAction<UiState["filterStatus"]>) {
      state.filterStatus = action.payload;
    },
    setSearch(state, action: PayloadAction<string>) {
      state.search = action.payload;
    },
    setSort(state, action: PayloadAction<{ field: SortField; dir: "asc" | "desc" }>) {
      state.sortField = action.payload.field;
      state.sortDir = action.payload.dir;
    },
    selectTask(state, action: PayloadAction<string | null>) {
      state.selectedTaskId = action.payload;
    },
  },
});

export const { setFilterType, setFilterStatus, setSearch, setSort, selectTask } = uiSlice.actions;
export default uiSlice.reducer;
