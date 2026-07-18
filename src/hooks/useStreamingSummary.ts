// src/hooks/useStreamingSummary.ts
import { useEffect, useRef, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:4000";

export type StreamStatus = "idle" | "streaming" | "done" | "error";

// Uses fetch + ReadableStream rather than EventSource so we can abort mid-flight
// when the user switches tasks (EventSource has no clean cancellation API).
export function useStreamingSummary(taskId: string | null) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<StreamStatus>("idle");
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();
    setText("");
    setStatus("idle");

    if (!taskId) return;

    const controller = new AbortController();
    abortRef.current = controller;
    setStatus("streaming");

    async function run() {
      try {
        const res = await fetch(`${API_BASE}/api/tasks/${taskId}/summary`, {
          signal: controller.signal,
        });
        if (!res.ok || !res.body) {
          throw new Error(`Stream failed: ${res.status}`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          // SSE frames are separated by a blank line; last chunk may be partial.
          const frames = buffer.split("\n\n");
          buffer = frames.pop() ?? "";

          for (const frame of frames) {
            const lines = frame.split("\n");
            const eventLine = lines.find((l) => l.startsWith("event:"));
            const dataLine = lines.find((l) => l.startsWith("data:"));
            if (eventLine?.includes("done")) {
              setStatus("done");
              return;
            }
            if (dataLine) {
              const raw = dataLine.slice("data:".length).trim();
              try {
                const chunkText: string = JSON.parse(raw);
                setText((prev) => prev + chunkText);
              } catch {
                // malformed frame — skip
              }
            }
          }
        }
        setStatus("done");
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
        setStatus("error");
      }
    }

    void run();

    return () => controller.abort();
  }, [taskId]);

  return { text, status };
}
