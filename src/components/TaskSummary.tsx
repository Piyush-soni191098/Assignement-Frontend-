// src/components/TaskSummary.tsx
"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import { useStreamingSummary } from "@/hooks/useStreamingSummary";

// rehype-raw is intentionally NOT imported — without it, react-markdown treats
// raw HTML as literal text, so the stream's <img onerror> / <script> payloads
// never become real DOM nodes. rehype-sanitize is layered on as defense-in-depth.
const sanitizeSchema = {
  ...defaultSchema,
  tagNames: (defaultSchema.tagNames ?? []).filter((t) => t !== "script"),
};

export function TaskSummary({ taskId }: { taskId: string | null }) {
  const { text, status } = useStreamingSummary(taskId);

  if (!taskId) {
    return <p className="text-sm text-gray-400">Select a task to see its AI summary.</p>;
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <h3 className="text-sm font-semibold text-gray-700">AI Summary</h3>
        {status === "streaming" && <span className="text-xs text-blue-500 animate-pulse">generating…</span>}
        {status === "error" && <span className="text-xs text-red-500">stream failed</span>}
      </div>
      <div className="prose prose-sm max-w-none border rounded p-3 bg-gray-50 min-h-[80px]">
        <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[[rehypeSanitize, sanitizeSchema]]}>
          {text || (status === "streaming" ? "…" : "")}
        </ReactMarkdown>
      </div>
      {status === "error" && (
        <p className="text-xs text-red-500 mt-1">Could not load the summary. Try selecting the task again.</p>
      )}
    </div>
  );
}
