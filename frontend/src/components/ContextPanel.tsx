'use client';

import { useAtom } from 'jotai';
import { patientContextAtom, contextPanelOpenAtom } from '@/store/atoms';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { ChevronLeft, ChevronRight, User, Stethoscope, MapPin, Beaker } from 'lucide-react';
import { useChat } from '@/hooks/useChat';

const QUICK_QUERIES = [
  'Latest treatment options',
  'Clinical trials available',
  'Recent research breakthroughs',
  'Drug interactions and side effects',
  'Prognosis and survival rates',
];

export function ContextPanel() {
  const [context, setContext] = useAtom(patientContextAtom);
  const [open, setOpen] = useAtom(contextPanelOpenAtom);
  const { sendMessage } = useChat();

  const update = (field: keyof typeof context) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setContext(prev => ({ ...prev, [field]: e.target.value }));

  if (!open) {
    return (
      <div className="flex flex-col items-center py-4 w-10 border-r border-gray-200 dark:border-gray-800">
        <button onClick={() => setOpen(true)} className="p-1 hover:text-blue-500 text-gray-400">
          <ChevronRight size={18} />
        </button>
      </div>
    );
  }

  return (
    <aside className="w-72 flex-shrink-0 border-r border-gray-200 dark:border-gray-800 flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-800">
        <span className="text-sm font-semibold text-gray-700 dark:text-gray-200">Patient Context</span>
        <button onClick={() => setOpen(false)} className="p-1 hover:text-blue-500 text-gray-400">
          <ChevronLeft size={16} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Patient Info */}
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1.5 mb-1">
              <User size={12} /> Patient Name
            </label>
            <Input
              placeholder="e.g. John Smith"
              value={context.patientName}
              onChange={update('patientName')}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1.5 mb-1">
              <Stethoscope size={12} /> Disease / Condition
            </label>
            <Input
              placeholder="e.g. Parkinson's disease"
              value={context.disease}
              onChange={update('disease')}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1.5 mb-1">
              <MapPin size={12} /> Location
            </label>
            <Input
              placeholder="e.g. Toronto, Canada"
              value={context.location}
              onChange={update('location')}
            />
          </div>
        </div>

        <hr className="border-gray-200 dark:border-gray-700" />

        {/* Quick queries */}
        <div>
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1.5 mb-2">
            <Beaker size={12} /> Quick Queries
          </p>
          <div className="space-y-1.5">
            {QUICK_QUERIES.map(q => (
              <button
                key={q}
                onClick={() => sendMessage(context.disease ? `${q} for ${context.disease}` : q)}
                className="w-full text-left text-xs px-3 py-2 rounded-md bg-gray-50 hover:bg-blue-50 hover:text-blue-700 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
