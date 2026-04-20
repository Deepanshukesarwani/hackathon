'use client';

import { useAtomValue, useAtom } from 'jotai';
import { messagesAtom, isLoadingAtom, errorAtom } from '@/store/atoms';
import { MessageBubble } from './MessageBubble';
import { ChatInput } from './ChatInput';
import { useChat } from '@/hooks/useChat';
import { useEffect, useRef } from 'react';
import { Loader2, AlertCircle, Microscope, Trash2 } from 'lucide-react';
import { Button } from './ui/button';

export function ChatWindow() {
  const messages = useAtomValue(messagesAtom);
  const isLoading = useAtomValue(isLoadingAtom);
  const [error, setError] = useAtom(errorAtom);
  const { clearSession } = useChat();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  return (
    <div className="flex flex-col flex-1 min-w-0 h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-2">
          <Microscope size={18} className="text-blue-600" />
          <span className="font-semibold text-sm text-gray-800 dark:text-white">Medical Research Assistant</span>
        </div>
        {messages.length > 0 && (
          <Button variant="ghost" size="icon" onClick={clearSession} title="Clear session">
            <Trash2 size={15} className="text-gray-400 hover:text-red-500" />
          </Button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {messages.length === 0 ? (
          <WelcomeScreen />
        ) : (
          <>
            {messages.map((msg, i) => (
              <MessageBubble key={msg.id} message={msg} index={i} />
            ))}
            {isLoading && <TypingIndicator />}
            {error && (
              <div className="flex items-center gap-2 text-red-500 text-sm mb-4 p-3 bg-red-50 dark:bg-red-950 rounded-lg">
                <AlertCircle size={14} />
                {error}
                <button className="ml-auto text-xs underline" onClick={() => setError(null)}>Dismiss</button>
              </div>
            )}
          </>
        )}
        <div ref={bottomRef} />
      </div>

      <ChatInput />
    </div>
  );
}

function WelcomeScreen() {
  const { sendMessage } = useChat();

  const examples = [
    'Latest treatment for lung cancer',
    'Clinical trials for diabetes in 2024',
    'Top researchers in Alzheimer\'s disease',
    'Recent studies on heart disease prevention',
    'Deep Brain Stimulation for Parkinson\'s',
  ];

  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-4 py-12">
      <div className="w-14 h-14 rounded-2xl bg-blue-100 dark:bg-blue-900 flex items-center justify-center mb-4">
        <Microscope size={28} className="text-blue-600 dark:text-blue-400" />
      </div>
      <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Medical Research Assistant</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md mb-8">
        Ask about treatments, clinical trials, and research publications. Set patient context in the left panel for personalized results.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-xl">
        {examples.map(ex => (
          <button
            key={ex}
            onClick={() => sendMessage(ex)}
            className="text-left text-xs px-3 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950 text-gray-600 dark:text-gray-300 transition-colors"
          >
            {ex}
          </button>
        ))}
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex gap-3 mb-4">
      <div className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
        <Loader2 size={14} className="text-blue-600 animate-spin" />
      </div>
      <div className="flex items-center gap-1 px-4 py-3 bg-gray-100 dark:bg-gray-800 rounded-2xl rounded-tl-sm">
        <span className="text-xs text-gray-500">Retrieving research & generating response</span>
        <span className="flex gap-0.5 ml-2">
          {[0, 1, 2].map(i => (
            <span key={i} className="w-1 h-1 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
          ))}
        </span>
      </div>
    </div>
  );
}
