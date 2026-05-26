import type { SearchResult } from '../types';

const ARXIV_API = 'https://export.arxiv.org/api/query';

// Use Electron IPC proxy when available (avoids CORS), fall back to direct fetch
async function apiGet(url: string): Promise<{ ok: boolean; status: number; text: string }> {
  if (window.electronAPI?.apiFetch) {
    return window.electronAPI.apiFetch(url, { accept: 'application/atom+xml' });
  }
  const res = await fetch(url, {
    headers: { 'Accept': 'application/atom+xml' },
  });
  return { ok: res.ok, status: res.status, text: await res.text() };
}

export async function searchArxiv(
  query: string,
  maxResults = 20
): Promise<SearchResult[]> {
  const terms = query.split(/\s+/).filter(t => t.length > 1);
  const searchQuery = terms.length > 1
    ? terms.map(t => `all:${encodeURIComponent(t)}`).join('+AND+')
    : `all:${encodeURIComponent(query)}`;

  const url = `${ARXIV_API}?search_query=${searchQuery}&start=0&max_results=${maxResults}&sortBy=relevance&sortOrder=descending`;

  const res = await apiGet(url);
  if (!res.ok) throw new Error(`arXiv API error: ${res.status}`);
  return parseArxivResponse(res.text);
}

function parseArxivResponse(xml: string): SearchResult[] {
  const results: SearchResult[] = [];
  const entries = xml.split('<entry>');
  for (let i = 1; i < entries.length; i++) {
    const entry = entries[i].split('</entry>')[0];
    const titleMatch = entry.match(/<title>([\s\S]*?)<\/title>/);
    const authors = entry.match(/<name>([\s\S]*?)<\/name>/g);
    const summaryMatch = entry.match(/<summary>([\s\S]*?)<\/summary>/);
    const idMatch = entry.match(/<id>([\s\S]*?)<\/id>/);
    const publishedMatch = entry.match(/<published>(\d{4})/);

    const title = titleMatch
      ? titleMatch[1].replace(/\s+/g, ' ').trim()
      : 'Untitled';
    const arxivId = idMatch
      ? idMatch[1].replace('http://arxiv.org/abs/', '').trim()
      : '';

    results.push({
      id: `arxiv_${arxivId}`,
      title,
      authors:
        authors?.map((a) => a.replace(/<\/?name>/g, '').trim()) || [],
      year: publishedMatch ? parseInt(publishedMatch[1]) : 0,
      abstract: summaryMatch
        ? summaryMatch[1].replace(/\s+/g, ' ').trim().substring(0, 500)
        : '',
      venue: '',
      citationCount: 0,
      url: idMatch ? idMatch[1].trim() : '',
      source: 'arxiv',
    });
  }
  return results;
}
