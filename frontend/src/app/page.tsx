'use client';

import { ContextPanel } from '@/components/ContextPanel';
import { ChatWindow } from '@/components/ChatWindow';
import { ResultsPanel } from '@/components/ResultsPanel';

export default function Home() {
  return (
    <div className="flex h-screen overflow-hidden bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100">
      <ContextPanel />
      <main className="flex flex-1 min-w-0 h-full">
        <ChatWindow />
      </main>
      <ResultsPanel />
    </div>
  );
}
