// src/components/TaskList.tsx
"use client";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectVisibleTasks } from "@/store/selectors";
import { setFilterType, setFilterStatus, setSearch, setSort } from "@/store/uiSlice";
import { selectTask } from "@/store/uiSlice";
import { fetchTasksPage } from "@/store/tasksSlice";
import type { SortField } from "@/store/uiSlice";

export function TaskList() {
  const dispatch = useAppDispatch();
  const tasks = useAppSelector(selectVisibleTasks);
  const ui = useAppSelector((s) => s.ui);
  const meta = useAppSelector((s) => s.tasks);
  const selectedId = useAppSelector((s) => s.ui.selectedTaskId);

  const totalPages = Math.max(1, Math.ceil(meta.total / meta.pageSize));

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-3">
        <input
          type="text"
          placeholder="Search title or id…"
          value={ui.search}
          onChange={(e) => dispatch(setSearch(e.target.value))}
          className="border rounded px-2 py-1 text-sm flex-1 min-w-[160px]"
        />
        <select
          value={ui.filterType}
          onChange={(e) => dispatch(setFilterType(e.target.value as typeof ui.filterType))}
          className="border rounded px-2 py-1 text-sm"
        >
          <option value="all">All types</option>
          <option value="image">Image</option>
          <option value="audio">Audio</option>
          <option value="text">Text</option>
          <option value="unknown">Unknown</option>
        </select>
        <select
          value={ui.filterStatus}
          onChange={(e) => dispatch(setFilterStatus(e.target.value as typeof ui.filterStatus))}
          className="border rounded px-2 py-1 text-sm"
        >
          <option value="all">All statuses</option>
          <option value="todo">Todo</option>
          <option value="in_progress">In progress</option>
          <option value="in_qa">In QA</option>
          <option value="blocked">Blocked</option>
          <option value="done">Done</option>
          <option value="unknown">Unknown</option>
        </select>
      </div>

      {meta.loading && <p className="text-sm text-gray-400 mb-2">Loading tasks…</p>}
      {meta.error && <p className="text-sm text-red-500 mb-2">Failed to load tasks: {meta.error}</p>}
      {meta.isStale && <p className="text-xs text-amber-600 mb-2">Showing cached data — refreshing…</p>}
      {!meta.loading && tasks.length === 0 && !meta.error && (
        <p className="text-sm text-gray-400 mb-2">No tasks match the current filters.</p>
      )}

      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="text-left border-b">
            <th className="py-1 pr-2">Title</th>
            <th className="py-1 pr-2">Type</th>
            <th className="py-1 pr-2">Status</th>
            <th className="py-1 pr-2">Assignee</th>
            <SortableHeader
              label="Annotations"
              field="annotationCount"
              current={ui.sortField}
              dir={ui.sortDir}
              onSort={(field, dir) => dispatch(setSort({ field, dir }))}
            />
            <SortableHeader
              label="Updated"
              field="updatedAt"
              current={ui.sortField}
              dir={ui.sortDir}
              onSort={(field, dir) => dispatch(setSort({ field, dir }))}
            />
          </tr>
        </thead>
        <tbody>
          {tasks.map((t) => (
            <tr
              key={t.id}
              onClick={() => dispatch(selectTask(t.id))}
              className={`cursor-pointer border-b hover:bg-gray-50 ${selectedId === t.id ? "bg-blue-50" : ""}`}
            >
              <td className="py-1 pr-2">{t.title}</td>
              <td className="py-1 pr-2">{t.type}</td>
              <td className="py-1 pr-2">{t.status}</td>
              <td className="py-1 pr-2">{t.assignee?.name ?? "—"}</td>
              <td className="py-1 pr-2">{t.annotationCount}</td>
              <td className="py-1 pr-2">{new Date(t.updatedAt).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex items-center gap-2 mt-3 text-sm">
        <button
          disabled={meta.page <= 1}
          onClick={() => dispatch(fetchTasksPage({ page: meta.page - 1, pageSize: meta.pageSize }))}
          className="px-2 py-1 border rounded disabled:opacity-40"
        >
          Prev
        </button>
        <span>
          Page {meta.page} / {totalPages}
        </span>
        <button
          disabled={meta.page >= totalPages}
          onClick={() => dispatch(fetchTasksPage({ page: meta.page + 1, pageSize: meta.pageSize }))}
          className="px-2 py-1 border rounded disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}

function SortableHeader({
  label,
  field,
  current,
  dir,
  onSort,
}: {
  label: string;
  field: SortField;
  current: SortField;
  dir: "asc" | "desc";
  onSort: (field: SortField, dir: "asc" | "desc") => void;
}) {
  const isActive = current === field;
  return (
    <th
      className="py-1 pr-2 cursor-pointer select-none"
      onClick={() => onSort(field, isActive && dir === "desc" ? "asc" : "desc")}
    >
      {label} {isActive ? (dir === "desc" ? "↓" : "↑") : ""}
    </th>
  );
}
