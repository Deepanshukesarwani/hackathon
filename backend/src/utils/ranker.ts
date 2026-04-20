import { Publication, ClinicalTrial } from '../models/Conversation';

function extractKeywords(query: string): string[] {
  const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'for', 'in', 'on', 'at', 'to', 'of', 'is', 'are', 'with', 'what', 'latest', 'recent', 'new', 'about']);
  return query
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .split(/\s+/)
    .filter(w => w.length > 2 && !stopWords.has(w));
}

function recencyScore(year: number): number {
  const currentYear = new Date().getFullYear();
  const age = currentYear - year;
  if (age <= 1) return 10;
  if (age <= 3) return 7;
  if (age <= 5) return 5;
  if (age <= 8) return 3;
  return 1;
}

function relevanceScore(text: string, keywords: string[]): number {
  if (!text) return 0;
  const lower = text.toLowerCase();
  return keywords.reduce((score, kw) => {
    const occurrences = (lower.match(new RegExp(kw, 'g')) || []).length;
    return score + Math.min(occurrences * 2, 8);
  }, 0);
}

function citationScore(count?: number): number {
  if (!count) return 0;
  return Math.min(Math.log10(count + 1) * 3, 10);
}

export function rankPublications(publications: Publication[], query: string, topN = 8): Publication[] {
  const keywords = extractKeywords(query);

  const scored = publications.map(pub => {
    const titleScore = relevanceScore(pub.title, keywords) * 3;
    const abstractScore = relevanceScore(pub.abstract, keywords);
    const rec = recencyScore(pub.year);
    const cit = citationScore(pub.citationCount);
    const score = titleScore + abstractScore + rec + cit;
    return { ...pub, score };
  });

  // Deduplicate by title similarity
  const seen = new Set<string>();
  const deduplicated = scored.filter(pub => {
    const key = pub.title.toLowerCase().slice(0, 60);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return deduplicated.sort((a, b) => (b.score ?? 0) - (a.score ?? 0)).slice(0, topN);
}

export function rankClinicalTrials(trials: ClinicalTrial[], query: string, topN = 6): ClinicalTrial[] {
  const keywords = extractKeywords(query);

  const statusPriority: Record<string, number> = {
    RECRUITING: 10,
    ACTIVE_NOT_RECRUITING: 7,
    ENROLLING_BY_INVITATION: 6,
    NOT_YET_RECRUITING: 5,
    COMPLETED: 3,
    TERMINATED: 1,
    WITHDRAWN: 0,
    UNKNOWN: 0,
  };

  const scored = trials.map(trial => {
    const titleRel = relevanceScore(trial.title, keywords) * 3;
    const eligRel = relevanceScore(trial.eligibility, keywords);
    const statusPri = statusPriority[trial.status] ?? 0;
    const score = titleRel + eligRel + statusPri;
    return { ...trial, score };
  });

  const seen = new Set<string>();
  const deduplicated = scored.filter(t => {
    const key = t.nctId || t.title.toLowerCase().slice(0, 60);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return deduplicated.sort((a, b) => (b.score ?? 0) - (a.score ?? 0)).slice(0, topN);
}
