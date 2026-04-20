'use client';

import { useAtom } from 'jotai';
import { inputAtom, isLoadingAtom } from '@/store/atoms';
import { useChat } from '@/hooks/useChat';
import { Button } from './ui/button';
import { Send, Loader2 } from 'lucide-react';
import { KeyboardEvent } from 'react';

export function ChatInput() {
  const [input, setInput] = useAtom(inputAtom);
  const [isLoading] = useAtom(isLoadingAtom);
  const { sendMessage } = useChat();

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="border-t border-gray-200 dark:border-gray-800 p-4">
      <div className="flex gap-2 items-end">
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask about treatments, research, clinical trials… (Enter to send, Shift+Enter for newline)"
          rows={2}
          disabled={isLoading}
          className="flex-1 resize-none rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-4 py-3 text-sm text-gray-800 dark:text-gray-200 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-60 transition-colors"
        />
        <Button
          onClick={() => sendMessage()}
          disabled={isLoading || !input.trim()}
          size="icon"
          className="h-10 w-10 flex-shrink-0 rounded-xl"
        >
          {isLoading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
        </Button>
      </div>
      <p className="text-xs text-gray-400 mt-1.5 text-center">
        For research purposes only — not a substitute for professional medical advice.
      </p>
    </div>
  );
}
