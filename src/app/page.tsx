// src/app/page.tsx
"use client";

import { TaskList } from "@/components/TaskList";
import { TaskDetail } from "@/components/TaskDetail";

export default function Home() {
  return (
    <main className="p-6 max-w-6xl mx-auto">
      <h1 className="text-xl font-semibold mb-4">Annotation Activity Console</h1>
      <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr] gap-6">
        <section>
          <TaskList />
        </section>
        <aside className="border-l pl-6">
          <TaskDetail />
        </aside>
      </div>
    </main>
  );
}
