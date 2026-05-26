import type { SearchResult } from '../types';

const OPENALEX_API = 'https://api.openalex.org/works';

async function apiGet(url: string): Promise<{ ok: boolean; status: number; text: string }> {
  if (window.electronAPI?.apiFetch) {
    return window.electronAPI.apiFetch(url, { accept: 'application/json' });
  }
  const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
  return { ok: res.ok, status: res.status, text: await res.text() };
}

export async function searchOpenAlex(
  query: string,
  limit = 20
): Promise<SearchResult[]> {
  const url = `${OPENALEX_API}?search=${encodeURIComponent(query)}&per_page=${limit}&select=id,doi,title,display_name,authorships,publication_year,abstract_inverted_index,cited_by_count,primary_location,relevance_score`;

  const res = await apiGet(url);
  if (!res.ok) {
    if (res.status === 429) throw new Error('OPENALEX_RATE_LIMITED');
    throw new Error(`OpenAlex API error: ${res.status}`);
  }
  const data = JSON.parse(res.text);
  return (data.results || []).map(parseOpenAlexItem);
}

function parseOpenAlexItem(item: Record<string, unknown>): SearchResult {
  const title = (item.display_name as string) || (item.title as string) || 'Untitled';

  const authorships = (item.authorships as Array<{
    author?: { display_name?: string };
  }>) || [];
  const authors = authorships.map((a) => a.author?.display_name || '').filter(Boolean);

  const year = (item.publication_year as number) || 0;

  // OpenAlex uses inverted index for abstracts; skip for now (would need reconstruction)
  const abstract = '';

  const venue =
    ((item.primary_location as Record<string, unknown>)?.source as Record<string, unknown>)
      ?.display_name as string || '';

  const citationCount = (item.cited_by_count as number) || 0;

  const url =
    ((item.primary_location as Record<string, unknown>)?.landing_page_url as string) ||
    (item.doi as string) ||
    `https://openalex.org/${item.id}`;

  return {
    id: `oa_${(item.id as string) || Math.random().toString(36).slice(2)}`,
    title,
    authors,
    year,
    abstract,
    venue,
    citationCount,
    url,
    source: 'openalex',
  };
}
