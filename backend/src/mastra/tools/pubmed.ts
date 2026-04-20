import axios from 'axios';
import { parseStringPromise } from 'xml2js';
import { Publication } from '../../models/Conversation';

const BASE_SEARCH = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi';
const BASE_FETCH = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi';

export async function fetchPubMed(query: string, maxResults = 80): Promise<Publication[]> {
  try {
    const searchRes = await axios.get(BASE_SEARCH, {
      params: {
        db: 'pubmed',
        term: query,
        retmax: maxResults,
        sort: 'pub date',
        retmode: 'json',
      },
      timeout: 15000,
    });

    const ids: string[] = searchRes.data?.esearchresult?.idlist ?? [];
    if (ids.length === 0) return [];

    const fetchRes = await axios.get(BASE_FETCH, {
      params: {
        db: 'pubmed',
        id: ids.join(','),
        retmode: 'xml',
      },
      timeout: 20000,
    });

    const parsed = await parseStringPromise(fetchRes.data, { explicitArray: true });
    const articles = parsed?.PubmedArticleSet?.PubmedArticle ?? [];

    return articles
      .map((article: any): Publication | null => {
        try {
          const medline = article.MedlineCitation?.[0];
          const articleData = medline?.Article?.[0];
          const pmid = medline?.PMID?.[0]?._ ?? medline?.PMID?.[0] ?? '';

          const title = articleData?.ArticleTitle?.[0]?._ ??
            articleData?.ArticleTitle?.[0] ?? '';

          const abstractTexts = articleData?.Abstract?.[0]?.AbstractText ?? [];
          const abstract = abstractTexts
            .map((t: any) => (typeof t === 'string' ? t : t._ ?? ''))
            .join(' ');

          const authorList = articleData?.AuthorList?.[0]?.Author ?? [];
          const authors = authorList.slice(0, 5).map((a: any) => {
            const last = a.LastName?.[0] ?? '';
            const fore = a.ForeName?.[0] ?? '';
            return `${last} ${fore}`.trim();
          });

          const pubDate = articleData?.Journal?.[0]?.JournalIssue?.[0]?.PubDate?.[0];
          const year = parseInt(pubDate?.Year?.[0] ?? pubDate?.MedlineDate?.[0]?.slice(0, 4) ?? '0', 10) || new Date().getFullYear();

          return {
            title: title || 'Untitled',
            abstract: abstract || 'No abstract available.',
            authors,
            year,
            source: 'PubMed',
            url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
          };
        } catch {
          return null;
        }
      })
      .filter(Boolean) as Publication[];
  } catch (err: any) {
    console.error('PubMed fetch error:', err.message);
    return [];
  }
}
