'use client';

import { Message } from '@/types';
import { useSetAtom } from 'jotai';
import { selectedMessageIndexAtom, activeTabAtom } from '@/store/atoms';
import { cn } from '@/lib/utils';
import { Badge } from './ui/badge';
import { BookOpen, FlaskConical, User, Bot, ChevronRight } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface Props {
  message: Message;
  index: number;
}

export function MessageBubble({ message, index }: Props) {
  const setSelectedIndex = useSetAtom(selectedMessageIndexAtom);
  const setActiveTab = useSetAtom(activeTabAtom);

  const isUser = message.role === 'user';
  const hasResults = message.publications?.length || message.clinicalTrials?.length;

  const showPublications = () => {
    setSelectedIndex(index);
    setActiveTab('publications');
  };

  const showTrials = () => {
    setSelectedIndex(index);
    setActiveTab('trials');
  };

  if (isUser) {
    return (
      <div className="flex justify-end mb-4">
        <div className="max-w-[75%]">
          <div className="flex items-center gap-2 justify-end mb-1">
            <span className="text-xs text-gray-400">You</span>
            <User size={14} className="text-gray-400" />
          </div>
          <div className="bg-blue-600 text-white rounded-2xl rounded-tr-sm px-4 py-3 text-sm leading-relaxed">
            {message.content}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-3 mb-6">
      <div className="flex-shrink-0 w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center mt-1">
        <Bot size={14} className="text-blue-600 dark:text-blue-400" />
      </div>
      <div className="flex-1 min-w-0">
        {/* Structured sections */}
        {message.response && (
          <div className="space-y-3 mb-3">
            {message.response.conditionOverview && (
              <Section title="Condition Overview" content={message.response.conditionOverview} />
            )}
            {message.response.researchInsights && (
              <Section title="Research Insights" content={message.response.researchInsights} />
            )}
            {message.response.clinicalTrialsSummary && (
              <Section title="Clinical Trials" content={message.response.clinicalTrialsSummary} />
            )}
            {message.response.recommendations && (
              <Section title="Recommendations" content={message.response.recommendations} />
            )}
          </div>
        )}

        {/* Fallback raw text */}
        {!message.response && (
          <div className="prose prose-sm dark:prose-invert max-w-none text-sm text-gray-800 dark:text-gray-200">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
          </div>
        )}

        {/* Stats + source buttons */}
        {hasResults ? (
          <div className="flex flex-wrap gap-2 mt-3">
            {message.stats && (
              <span className="text-xs text-gray-400">
                Retrieved {message.stats.totalPublicationsFetched} papers, {message.stats.totalTrialsFetched} trials →
              </span>
            )}
            {(message.publications?.length ?? 0) > 0 && (
              <button
                onClick={showPublications}
                className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-800 font-medium"
              >
                <BookOpen size={12} />
                {message.publications!.length} Publications
                <ChevronRight size={10} />
              </button>
            )}
            {(message.clinicalTrials?.length ?? 0) > 0 && (
              <button
                onClick={showTrials}
                className="flex items-center gap-1.5 text-xs text-purple-600 hover:text-purple-800 font-medium"
              >
                <FlaskConical size={12} />
                {message.clinicalTrials!.length} Clinical Trials
                <ChevronRight size={10} />
              </button>
            )}
            {message.queryUsed && (
              <Badge variant="outline" className="text-xs">
                Query: {message.queryUsed.slice(0, 50)}{message.queryUsed.length > 50 ? '…' : ''}
              </Badge>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Section({ title, content }: { title: string; content: string }) {
  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
      <div className="px-3 py-1.5 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <span className="text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">{title}</span>
      </div>
      <div className="px-3 py-2.5 prose prose-sm dark:prose-invert max-w-none text-sm text-gray-800 dark:text-gray-200">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
      </div>
    </div>
  );
}
