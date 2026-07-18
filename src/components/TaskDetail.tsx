// src/components/TaskDetail.tsx
"use client";

import { useAppSelector } from "@/store/hooks";
import { selectSelectedTask } from "@/store/selectors";
import { TaskSummary } from "./TaskSummary";

export function TaskDetail() {
  const task = useAppSelector(selectSelectedTask);

  if (!task) {
    return <p className="text-sm text-gray-400">Select a task from the list to see details.</p>;
  }

  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-base font-semibold">{task.title}</h2>
        <p className="text-xs text-gray-500">{task.id}</p>
      </div>
      <dl className="text-sm grid grid-cols-2 gap-y-1">
        <dt className="text-gray-500">Type</dt>
        <dd>{task.type === "unknown" ? `unknown (${task.rawType})` : task.type}</dd>
        <dt className="text-gray-500">Status</dt>
        <dd>{task.status}</dd>
        <dt className="text-gray-500">Assignee</dt>
        <dd>{task.assignee?.name ?? "Unassigned"}</dd>
        <dt className="text-gray-500">Annotations</dt>
        <dd>{task.annotationCount}</dd>
        <dt className="text-gray-500">Updated</dt>
        <dd>{new Date(task.updatedAt).toLocaleString()}</dd>
      </dl>
      <TaskSummary taskId={task.id} />
    </div>
  );
}
