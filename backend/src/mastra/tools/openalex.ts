import axios from 'axios';
import { Publication } from '../../models/Conversation';

const BASE = 'https://api.openalex.org/works';
const USER_EMAIL = process.env.OPENALEX_EMAIL || 'research@medassistant.app';

async function fetchPage(query: string, page: number, perPage: number, sort: string): Promise<Publication[]> {
  try {
    const res = await axios.get(BASE, {
      params: {
        search: query,
        'per-page': perPage,
        page,
        sort,
        filter: 'from_publication_date:2015-01-01,type:article',
      },
      headers: {
        'User-Agent': `MedicalResearchAssistant/1.0 (mailto:${USER_EMAIL})`,
      },
      timeout: 15000,
    });

    const results = res.data?.results ?? [];
    return results
      .map((work: any): Publication | null => {
        const title = work.title ?? work.display_name ?? '';
        if (!title) return null;

        const abstract = work.abstract ?? reconstructAbstract(work.abstract_inverted_index) ?? '';
        const authors = (work.authorships ?? [])
          .slice(0, 5)
          .map((a: any) => a.author?.display_name ?? '')
          .filter(Boolean);
        const year = work.publication_year ?? new Date().getFullYear();
        const doi = work.doi?.replace('https://doi.org/', '');
        const url = doi ? `https://doi.org/${doi}` : (work.primary_location?.landing_page_url ?? work.id ?? '');
        const citationCount = work.cited_by_count ?? 0;

        return { title, abstract, authors, year, source: 'OpenAlex', url, citationCount };
      })
      .filter(Boolean) as Publication[];
  } catch (err: any) {
    console.error(`OpenAlex fetch error (page ${page}, sort: ${sort}):`, err.message);
    return [];
  }
}

export async function fetchOpenAlex(query: string, maxResults = 120): Promise<Publication[]> {
  const perPage = 50;
  const halfMax = Math.ceil(maxResults / 2);

  // Fetch by relevance AND recency in parallel, then merge
  const [relevanceResults, recencyResults] = await Promise.all([
    fetchPage(query, 1, Math.min(perPage, halfMax), 'relevance_score:desc'),
    fetchPage(query, 1, Math.min(perPage, halfMax), 'publication_date:desc'),
  ]);

  // If still under max, fetch page 2 of relevance
  let extra: Publication[] = [];
  if (relevanceResults.length + recencyResults.length < maxResults) {
    extra = await fetchPage(query, 2, perPage, 'relevance_score:desc');
  }

  // Merge and deduplicate by title
  const seen = new Set<string>();
  const all: Publication[] = [];
  for (const pub of [...relevanceResults, ...recencyResults, ...extra]) {
    const key = pub.title.toLowerCase().slice(0, 80);
    if (!seen.has(key)) {
      seen.add(key);
      all.push(pub);
    }
  }

  return all.slice(0, maxResults);
}

function reconstructAbstract(invertedIndex: Record<string, number[]> | null | undefined): string {
  if (!invertedIndex) return '';
  const positions: Array<[number, string]> = [];
  for (const [word, indices] of Object.entries(invertedIndex)) {
    for (const idx of indices) {
      positions.push([idx, word]);
    }
  }
  positions.sort((a, b) => a[0] - b[0]);
  return positions.map(([, w]) => w).join(' ');
}
