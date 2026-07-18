// src/hooks/useTaskFeed.ts
import { useEffect, useRef } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { applyFeedEvent, clearPendingUnknownId, fetchTaskById } from "@/store/tasksSlice";
import { selectPendingUnknownIds } from "@/store/selectors";
import type { TaskFeedEvent } from "@/types/task";

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:4000/ws";

function isTaskFeedEvent(value: unknown): value is TaskFeedEvent {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    (v.kind === "task.updated" || v.kind === "task.assigned" || v.kind === "annotation.created") &&
    typeof v.payload === "object" &&
    v.payload !== null
  );
}

export function useTaskFeed() {
  const dispatch = useAppDispatch();
  const pendingUnknownIds = useAppSelector(selectPendingUnknownIds);
  const reconnectAttempt = useRef(0);
  const closedByUs = useRef(false);

  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    function connect() {
      ws = new WebSocket(WS_URL);

      ws.onopen = () => {
        reconnectAttempt.current = 0;
      };

      ws.onmessage = (event: MessageEvent) => {
        let parsed: unknown;
        try {
          parsed = JSON.parse(event.data);
        } catch {
          return;
        }
        if (isTaskFeedEvent(parsed)) {
          dispatch(applyFeedEvent(parsed));
        }
      };

      ws.onclose = () => {
        if (closedByUs.current) return;
        // Exponential backoff capped at 10s.
        const delay = Math.min(10_000, 500 * 2 ** reconnectAttempt.current);
        reconnectAttempt.current += 1;
        reconnectTimer = setTimeout(connect, delay);
      };

      ws.onerror = () => {
        ws?.close();
      };
    }

    connect();

    return () => {
      closedByUs.current = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [dispatch]);

  // Backfill tasks that WS events referenced before we'd loaded their page.
  useEffect(() => {
    pendingUnknownIds.forEach((id) => {
      dispatch(fetchTaskById(id))
        .unwrap()
        .catch(() => {
          // On 404/network error, drop the id so we don't retry forever.
          dispatch(clearPendingUnknownId(id));
        });
    });
  }, [pendingUnknownIds, dispatch]);
}
