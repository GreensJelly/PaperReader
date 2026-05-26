import type { SearchResult } from '../types';
import { searchSemanticScholar } from './semanticScholar';
import { searchArxiv } from './arxiv';
import { searchCrossref } from './crossref';
import { searchOpenAlex } from './openalex';

// Preprocess query: strip noise, limit length, normalize
function normalizeQuery(q: string): string {
  return q
    .replace(/[^\w\s\-.,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200);
}

// Extract 2-5 core English keywords from text
function extractKeywords(text: string): string[] {
  const cleaned = text.replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ');
  const words = cleaned
    .split(' ')
    .filter(w => w.length > 2 && !/^(the|and|for|are|but|not|you|all|can|had|her|was|one|our|out|has|have|been|some|them|than|that|this|with|from|they|will|their|these|those|would|about|which|there|could|should|shall|being|doing|having|where|after|before|above|below|under|over|again|further|between|through|during|paper|study|research|method|result|using|based)$/i.test(w));
  const unique = [...new Set(words)];
  return unique.slice(0, 5);
}

// Generate query variants from narrow to broad
function generateVariants(query: string): string[] {
  const normalized = normalizeQuery(query);
  const keywords = extractKeywords(normalized);

  const variants: string[] = [];
  // Variant 1: original (cleaned)
  if (normalized.length >= 2) variants.push(normalized);
  // Variant 2: first 3 keywords
  if (keywords.length >= 3) variants.push(keywords.slice(0, 3).join(' '));
  // Variant 3: first 2 keywords
  if (keywords.length >= 2) variants.push(keywords.slice(0, 2).join(' '));
  // Variant 4: single most specific keyword
  if (keywords.length >= 1) {
    const longest = keywords.reduce((a, b) => a.length >= b.length ? a : b);
    if (!variants.includes(longest)) variants.push(longest);
  }

  return [...new Set(variants)];
}

// Title similarity for dedup (simple normalized overlap)
function titleSimilarity(a: string, b: string): number {
  const na = a.toLowerCase().replace(/[^a-z0-9]/g, '');
  const nb = b.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!na || !nb) return 0;
  const shorter = na.length < nb.length ? na : nb;
  const longer = na.length < nb.length ? nb : na;
  let matches = 0;
  for (let i = 0; i < shorter.length; i++) {
    if (longer.includes(shorter[i])) matches++;
  }
  return matches / longer.length;
}

// Deduplicate results by title similarity
function deduplicate(results: SearchResult[]): SearchResult[] {
  const seen: SearchResult[] = [];
  for (const r of results) {
    const dup = seen.find(s => titleSimilarity(s.title, r.title) > 0.8);
    if (dup) {
      if (r.citationCount > dup.citationCount) {
        seen[seen.indexOf(dup)] = r;
      }
    } else {
      seen.push(r);
    }
  }
  return seen;
}

export interface SearchMeta {
  queryUsed: string;
  sourceCounts: { semantic_scholar: number; arxiv: number; crossref: number; openalex: number };
  expanded: boolean;
  errors: string[];
}

export async function smartSearch(
  query: string,
  source: 'both' | 'semantic_scholar' | 'arxiv' | 'crossref' | 'openalex' = 'both',
  yearMin?: number,
  yearMax?: number,
): Promise<{ results: SearchResult[]; meta: SearchMeta }> {
  const variants = generateVariants(query);
  let allResults: SearchResult[] = [];
  let queryUsed = variants[0] || query;
  let expanded = false;
  const errors: string[] = [];
  const failedSources = new Set<string>();

  for (const variant of variants) {
    const batch: SearchResult[] = [];
    const isBoth = source === 'both';

    // Wrap each API call with a 6s timeout so slow APIs don't block fast ones
    const withTimeout = <T>(p: Promise<T>, ms: number): Promise<T> =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('TIMEOUT')), ms);
        p.then(v => { clearTimeout(timer); resolve(v); })
         .catch(e => { clearTimeout(timer); reject(e); });
      });

    const promises: Promise<SearchResult[]>[] = [];

    if (isBoth || source === 'semantic_scholar') {
      promises.push(
        withTimeout(searchSemanticScholar(variant, 8), 6000).catch((e: Error) => {
          if (!failedSources.has('ss')) {
            failedSources.add('ss');
            const msg = e.message === 'SEMANTIC_SCHOLAR_RATE_LIMITED'
              ? 'Semantic Scholar 请求过于频繁，请稍后再试'
              : e.message === 'TIMEOUT'
              ? 'Semantic Scholar 响应超时'
              : 'Semantic Scholar 暂时不可用';
            if (!errors.includes(msg)) errors.push(msg);
          }
          return [];
        })
      );
    }

    if (isBoth || source === 'arxiv') {
      promises.push(
        withTimeout(searchArxiv(variant, 8), 8000).catch((e: Error) => {
          if (!failedSources.has('arxiv')) {
            failedSources.add('arxiv');
            const msg = e.message === 'TIMEOUT'
              ? 'arXiv 响应超时'
              : `arXiv 请求失败: ${e.message}`;
            if (!errors.includes(msg)) errors.push(msg);
          }
          return [];
        })
      );
    }

    if (isBoth || source === 'crossref') {
      promises.push(
        withTimeout(searchCrossref(variant, 8), 6000).catch((e: Error) => {
          if (!failedSources.has('crossref')) {
            failedSources.add('crossref');
            const msg = e.message === 'TIMEOUT'
              ? 'CrossRef 响应超时'
              : 'CrossRef 请求失败';
            if (!errors.includes(msg)) errors.push(msg);
          }
          return [];
        })
      );
    }

    if (isBoth || source === 'openalex') {
      promises.push(
        withTimeout(searchOpenAlex(variant, 8), 6000).catch((e: Error) => {
          if (!failedSources.has('openalex')) {
            failedSources.add('openalex');
            const msg = e.message === 'OPENALEX_RATE_LIMITED'
              ? 'OpenAlex 请求过于频繁，请稍后再试'
              : e.message === 'TIMEOUT'
              ? 'OpenAlex 响应超时'
              : 'OpenAlex 暂时不可用';
            if (!errors.includes(msg)) errors.push(msg);
          }
          return [];
        })
      );
    }

    const results = await Promise.all(promises);
    for (const r of results) batch.push(...r);

    allResults.push(...batch);

    if (allResults.length >= 3) {
      queryUsed = variant;
      break;
    }
    expanded = true;
  }

  if (allResults.length === 0 && errors.length === 0 && variants.length > 0) {
    errors.push('无法连接到论文数据库，请检查网络连接');
  }

  allResults = deduplicate(allResults);

  if (yearMin || yearMax) {
    allResults = allResults.filter(r => {
      if (yearMin && r.year < yearMin) return false;
      if (yearMax && r.year > yearMax) return false;
      return true;
    });
  }

  allResults.sort((a, b) => b.citationCount - a.citationCount || b.year - a.year);

  const sourceCounts = {
    semantic_scholar: allResults.filter(r => r.source === 'semantic_scholar').length,
    arxiv: allResults.filter(r => r.source === 'arxiv').length,
    crossref: allResults.filter(r => r.source === 'crossref').length,
    openalex: allResults.filter(r => r.source === 'openalex').length,
  };

  return { results: allResults, meta: { queryUsed, sourceCounts, expanded, errors } };
}
