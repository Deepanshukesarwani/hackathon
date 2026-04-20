'use client';

import { useAtom, useAtomValue } from 'jotai';
import { activeTabAtom, selectedMessageAtom } from '@/store/atoms';
import { Badge } from './ui/badge';
import { ExternalLink, BookOpen, FlaskConical, Users, Calendar, MapPin, Phone } from 'lucide-react';
import { ClinicalTrial, Publication } from '@/types';
import { cn } from '@/lib/utils';

const STATUS_VARIANT: Record<string, 'success' | 'warning' | 'secondary' | 'destructive' | 'outline'> = {
  RECRUITING: 'success',
  ACTIVE_NOT_RECRUITING: 'warning',
  NOT_YET_RECRUITING: 'secondary',
  COMPLETED: 'secondary',
  TERMINATED: 'destructive',
  WITHDRAWN: 'destructive',
};

export function ResultsPanel() {
  const [activeTab, setActiveTab] = useAtom(activeTabAtom);
  const selectedMessage = useAtomValue(selectedMessageAtom);

  const publications = selectedMessage?.publications ?? [];
  const trials = selectedMessage?.clinicalTrials ?? [];

  return (
    <aside className="w-96 flex-shrink-0 border-l border-gray-200 dark:border-gray-800 flex flex-col">
      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-800">
        <button
          onClick={() => setActiveTab('publications')}
          className={cn(
            'flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-medium transition-colors',
            activeTab === 'publications'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'
          )}
        >
          <BookOpen size={13} />
          Publications ({publications.length})
        </button>
        <button
          onClick={() => setActiveTab('trials')}
          className={cn(
            'flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-medium transition-colors',
            activeTab === 'trials'
              ? 'text-purple-600 border-b-2 border-purple-600'
              : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'
          )}
        >
          <FlaskConical size={13} />
          Trials ({trials.length})
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {activeTab === 'publications' ? (
          publications.length > 0 ? (
            publications.map((pub, i) => <PublicationCard key={i} pub={pub} index={i} />)
          ) : (
            <EmptyState icon={<BookOpen size={24} />} text="No publications for this query yet." />
          )
        ) : trials.length > 0 ? (
          trials.map((trial, i) => <TrialCard key={i} trial={trial} index={i} />)
        ) : (
          <EmptyState icon={<FlaskConical size={24} />} text="No clinical trials for this query yet." />
        )}
      </div>
    </aside>
  );
}

function PublicationCard({ pub, index }: { pub: Publication; index: number }) {
  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 hover:border-blue-300 dark:hover:border-blue-700 transition-colors">
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <span className="text-xs font-bold text-blue-600">#{index + 1}</span>
        <Badge variant={pub.source === 'PubMed' ? 'default' : 'secondary'}>{pub.source}</Badge>
      </div>
      <h3 className="text-xs font-semibold text-gray-800 dark:text-gray-200 leading-snug mb-1.5">
        {pub.title}
      </h3>
      {pub.authors.length > 0 && (
        <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mb-1">
          <Users size={10} />
          {pub.authors.slice(0, 3).join(', ')}{pub.authors.length > 3 ? ' et al.' : ''}
        </p>
      )}
      <p className="text-xs text-gray-500 flex items-center gap-1 mb-2">
        <Calendar size={10} /> {pub.year}
        {pub.citationCount ? (
          <span className="ml-2 text-gray-400">· {pub.citationCount.toLocaleString()} citations</span>
        ) : null}
      </p>
      {pub.abstract && (
        <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed line-clamp-3 mb-2">
          {pub.abstract}
        </p>
      )}
      <a
        href={pub.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 font-medium"
      >
        View paper <ExternalLink size={10} />
      </a>
    </div>
  );
}

function TrialCard({ trial, index }: { trial: ClinicalTrial; index: number }) {
  const statusVariant = STATUS_VARIANT[trial.status] ?? 'outline';

  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 hover:border-purple-300 dark:hover:border-purple-700 transition-colors">
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <span className="text-xs font-bold text-purple-600">#{index + 1}</span>
        <Badge variant={statusVariant}>{trial.status.replace(/_/g, ' ')}</Badge>
      </div>
      <h3 className="text-xs font-semibold text-gray-800 dark:text-gray-200 leading-snug mb-1.5">
        {trial.title}
      </h3>
      {trial.nctId && (
        <p className="text-xs text-gray-500 mb-1 font-mono">{trial.nctId}</p>
      )}
      {trial.locations.length > 0 && (
        <p className="text-xs text-gray-500 flex items-center gap-1 mb-1">
          <MapPin size={10} /> {trial.locations.slice(0, 2).join(' · ')}
        </p>
      )}
      {trial.contact && trial.contact !== 'See ClinicalTrials.gov' && (
        <p className="text-xs text-gray-500 flex items-center gap-1 mb-1.5">
          <Phone size={10} /> {trial.contact.slice(0, 60)}
        </p>
      )}
      <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed line-clamp-3 mb-2">
        {trial.eligibility}
      </p>
      <a
        href={trial.url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-xs text-purple-600 hover:text-purple-800 font-medium"
      >
        View trial <ExternalLink size={10} />
      </a>
    </div>
  );
}

function EmptyState({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-48 text-gray-400 gap-2">
      {icon}
      <p className="text-xs text-center">{text}</p>
    </div>
  );
}
