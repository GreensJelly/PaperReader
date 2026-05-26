import type { SearchResult } from '../types';

const SEMANTIC_SCHOLAR_API = 'https://api.semanticscholar.org/graph/v1';

// Use Electron IPC proxy when available (avoids CORS), fall back to direct fetch
async function apiGet(url: string): Promise<{ ok: boolean; status: number; text: string }> {
  if (window.electronAPI?.apiFetch) {
    return window.electronAPI.apiFetch(url, { accept: 'application/json' });
  }
  const res = await fetch(url, {
    headers: { 'Accept': 'application/json' },
  });
  return { ok: res.ok, status: res.status, text: await res.text() };
}

export async function searchSemanticScholar(
  query: string,
  limit = 20
): Promise<SearchResult[]> {
  const url = `${SEMANTIC_SCHOLAR_API}/paper/search?query=${encodeURIComponent(query)}&limit=${limit}&fields=title,authors,year,abstract,venue,citationCount,url,externalIds,publicationTypes,journal`;

  const res = await apiGet(url);
  if (!res.ok) {
    const code = res.status;
    if (code === 429) throw new Error('SEMANTIC_SCHOLAR_RATE_LIMITED');
    throw new Error(`Semantic Scholar API error: ${code}`);
  }
  const data = JSON.parse(res.text);
  return (data.data || []).map(paperToResult);
}

function paperToResult(p: Record<string, unknown>): SearchResult {
  return {
    id: `ss_${p.paperId || ''}`,
    title: (p.title as string) || 'Untitled',
    authors: ((p.authors as Array<{ name: string }>) || []).map((a) => a.name),
    year: (p.year as number) || 0,
    abstract: (p.abstract as string) || '',
    venue: (p.venue as string) || '',
    citationCount: (p.citationCount as number) || 0,
    url: (p.url as string) || `https://api.semanticscholar.org/${p.paperId}`,
    source: 'semantic_scholar',
  };
}

export async function getPaperReferences(
  paperId: string
): Promise<SearchResult[]> {
  const url = `${SEMANTIC_SCHOLAR_API}/paper/${paperId}/references?limit=20&fields=title,authors,year,abstract,venue,citationCount,url`;
  const res = await apiGet(url);
  if (!res.ok) return [];
  const data = JSON.parse(res.text);
  return (data.data || []).map(
    (r: { citedPaper: Record<string, unknown> }) => paperToResult(r.citedPaper)
  );
}

export async function getPaperCitations(
  paperId: string
): Promise<SearchResult[]> {
  const url = `${SEMANTIC_SCHOLAR_API}/paper/${paperId}/citations?limit=20&fields=title,authors,year,abstract,venue,citationCount,url`;
  const res = await apiGet(url);
  if (!res.ok) return [];
  const data = JSON.parse(res.text);
  return (data.data || []).map(
    (r: { citingPaper: Record<string, unknown> }) =>
      paperToResult(r.citingPaper)
  );
}
