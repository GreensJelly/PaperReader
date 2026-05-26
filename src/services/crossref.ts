import type { SearchResult } from '../types';

const CROSSREF_API = 'https://api.crossref.org/works';

async function apiGet(url: string): Promise<{ ok: boolean; status: number; text: string }> {
  if (window.electronAPI?.apiFetch) {
    return window.electronAPI.apiFetch(url, { accept: 'application/json' });
  }
  const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
  return { ok: res.ok, status: res.status, text: await res.text() };
}

export async function searchCrossref(
  query: string,
  limit = 20
): Promise<SearchResult[]> {
  const url = `${CROSSREF_API}?query=${encodeURIComponent(query)}&rows=${limit}&select=title,author,abstract,DOI,created,issued,URL,publisher,type`;

  const res = await apiGet(url);
  if (!res.ok) throw new Error(`CrossRef API error: ${res.status}`);
  const data = JSON.parse(res.text);
  return (data.message?.items || []).map(parseCrossrefItem);
}

function parseCrossrefItem(item: Record<string, unknown>): SearchResult {
  const titleArr = item.title as string[] | undefined;
  const title = titleArr?.[0]?.replace(/<[^>]+>/g, '').trim() || 'Untitled';

  const authors = ((item.author as Array<{ given?: string; family?: string }>) || []).map(
    (a) => [a.given, a.family].filter(Boolean).join(' ')
  );

  const created = item.created as { 'date-parts'?: Array<[number]> } | undefined;
  const issued = item.issued as { 'date-parts'?: Array<[number]> } | undefined;
  const dateParts = created?.['date-parts']?.[0] || issued?.['date-parts']?.[0];
  const year = dateParts?.[0] || 0;

  let abstract = '';
  const rawAbstract = item.abstract as string | undefined;
  if (rawAbstract) {
    abstract = rawAbstract
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .substring(0, 500);
  }

  const doi = item.DOI as string | undefined;
  const publisher = item.publisher as string | undefined;

  return {
    id: `cr_${doi || Math.random().toString(36).slice(2)}`,
    title,
    authors,
    year,
    abstract,
    venue: publisher || '',
    citationCount: 0,
    url: doi ? `https://doi.org/${doi}` : ((item.URL as string) || ''),
    source: 'crossref',
  };
}
