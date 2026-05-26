import { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '../stores/useStore';
import PanelWrapper from './PanelWrapper';
import { smartSearch, type SearchMeta } from '../services/searchEngine';
import { generateSearchKeywords, recommendPapers } from '../services/deepseek';
import { getHistory, addHistory, clearHistory, removeHistoryItem, type HistoryItem } from '../services/searchHistory';
import type { SearchResult } from '../types';

// ── Bookmark helpers ────────────────────────────────────
const BOOKMARK_KEY = 'paper_reader_bookmarks';

function getBookmarks(): string[] {
  try { return JSON.parse(localStorage.getItem(BOOKMARK_KEY) || '[]'); } catch { return []; }
}
function toggleBookmark(id: string): string[] {
  const bm = getBookmarks();
  const next = bm.includes(id) ? bm.filter(x => x !== id) : [...bm, id];
  localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next));
  return next;
}

// ── BibTeX generator ─────────────────────────────────────
function generateBibTeX(r: SearchResult): string {
  const key = r.authors[0]?.split(' ').pop()?.toLowerCase() || 'unknown';
  const year = r.year || new Date().getFullYear();
  const venue = r.venue || r.source === 'arxiv' ? 'arXiv preprint' : 'Unknown';
  return `@article{${key}${year},
  title   = {${r.title}},
  author  = {${r.authors.join(' and ')}},
  year    = {${year}},
  journal = {${venue}},
  url     = {${r.url}},
}`;
}

// ── Skeleton ─────────────────────────────────────────────
const SkeletonItem = () => (
  <div style={{
    background: 'linear-gradient(135deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01))',
    borderRadius: 14,
    border: '1px solid rgba(255,255,255,0.04)',
    padding: 14,
    marginBottom: 8,
  }}>
    <div style={{
      height: 14, width: '75%',
      background: 'linear-gradient(90deg, rgba(255,255,255,0.05) 25%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.05) 75%)',
      backgroundSize: '200% 100%',
      animation: 'shimmer 1.5s ease-in-out infinite',
      borderRadius: 4, marginBottom: 10,
    }} />
    <div style={{
      height: 10, width: '35%',
      background: 'linear-gradient(90deg, rgba(255,255,255,0.03) 25%, rgba(255,255,255,0.06) 50%, rgba(255,255,255,0.03) 75%)',
      backgroundSize: '200% 100%',
      animation: 'shimmer 1.5s ease-in-out infinite',
      borderRadius: 4, marginBottom: 10,
    }} />
    <div style={{
      height: 10, width: '90%',
      background: 'linear-gradient(90deg, rgba(255,255,255,0.02) 25%, rgba(255,255,255,0.05) 50%, rgba(255,255,255,0.02) 75%)',
      backgroundSize: '200% 100%',
      animation: 'shimmer 1.5s ease-in-out infinite',
      borderRadius: 4, marginBottom: 4,
    }} />
    <div style={{
      height: 10, width: '50%',
      background: 'linear-gradient(90deg, rgba(255,255,255,0.02) 25%, rgba(255,255,255,0.05) 50%, rgba(255,255,255,0.02) 75%)',
      backgroundSize: '200% 100%',
      animation: 'shimmer 1.5s ease-in-out infinite',
      borderRadius: 4,
    }} />
  </div>
);

// ── Result Card ──────────────────────────────────────────
function ResultCard({ r, bookmarks, onToggleBmark, onCopyBib }: {
  r: SearchResult; bookmarks: string[]; onToggleBmark: () => void; onCopyBib: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [showBib, setShowBib] = useState(false);
  const [copied, setCopied] = useState(false);
  const isBm = bookmarks.includes(r.id);

  return (
    <div style={{
      background: 'linear-gradient(135deg, rgba(255,255,255,0.04), rgba(255,255,255,0.02))',
      borderRadius: 14,
      border: '1px solid rgba(255,255,255,0.05)',
      padding: 14,
      marginBottom: 8,
      transition: 'border-color 0.2s',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <a
            href={r.url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: 'rgba(255,255,255,0.88)',
              textDecoration: 'none',
              lineHeight: 1.4,
              display: 'block',
              marginBottom: 4,
            }}
          >
            {r.title}
          </a>
          <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.28)', margin: '0 0 6px 0' }}>
            {r.authors.slice(0, 3).join(', ')}{r.authors.length > 3 ? ' 等' : ''} · {r.year || '未知'}
          </p>
          {r.abstract && (expanded ? (
            <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.38)', margin: '0 0 8px 0', lineHeight: 1.6 }}>{r.abstract}</p>
          ) : (
            <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.22)', margin: '0 0 8px 0', lineHeight: 1.5 }}>
              {r.abstract.substring(0, 120)}{r.abstract.length > 120 ? '...' : ''}
              {r.abstract.length > 120 && (
                <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setExpanded(true); }} style={{
                  color: '#60a5fa', background: 'none', border: 'none', cursor: 'pointer',
                  fontSize: 11, padding: 0, marginLeft: 4, fontWeight: 500,
                }}>
                  展开
                </button>
              )}
            </p>
          ))}
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flexShrink: 0 }}>
          <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onToggleBmark(); }} style={{
            width: 28, height: 28, borderRadius: 8,
            background: isBm ? 'rgba(251,191,36,0.12)' : 'rgba(255,255,255,0.04)',
            border: isBm ? '1px solid rgba(251,191,36,0.2)' : '1px solid rgba(255,255,255,0.06)',
            cursor: 'pointer', fontSize: 14, color: isBm ? '#fbbf24' : 'rgba(255,255,255,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'all 0.15s',
          }} title={isBm ? '取消收藏' : '收藏'}>
            {isBm ? '★' : '☆'}
          </button>
          <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); setShowBib(!showBib); }} style={{
            width: 28, height: 28, borderRadius: 8,
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.06)',
            cursor: 'pointer', fontSize: 12, color: 'rgba(255,255,255,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }} title="引用">
            ❝
          </button>
        </div>
      </div>

      {/* Meta row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span style={{
          fontSize: 10, padding: '3px 8px', borderRadius: 8,
          background:
            r.source === 'semantic_scholar' ? 'rgba(59,130,246,0.12)' :
            r.source === 'arxiv' ? 'rgba(16,185,129,0.12)' :
            r.source === 'crossref' ? 'rgba(245,158,11,0.12)' :
            'rgba(139,92,246,0.12)',
          color:
            r.source === 'semantic_scholar' ? '#93c5fd' :
            r.source === 'arxiv' ? '#6ee7b7' :
            r.source === 'crossref' ? '#fcd34d' :
            '#c4b5fd',
          border:
            r.source === 'semantic_scholar' ? '1px solid rgba(59,130,246,0.15)' :
            r.source === 'arxiv' ? '1px solid rgba(16,185,129,0.15)' :
            r.source === 'crossref' ? '1px solid rgba(245,158,11,0.15)' :
            '1px solid rgba(139,92,246,0.15)',
        }}>
          {r.source === 'semantic_scholar' ? 'Semantic Scholar' :
           r.source === 'arxiv' ? 'arXiv' :
           r.source === 'crossref' ? 'CrossRef' :
           'OpenAlex'}
        </span>
        {r.citationCount > 0 && <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.2)' }}>引用 {r.citationCount}</span>}
        {r.venue && <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.22)' }}>{r.venue}</span>}
      </div>

      {/* BibTeX popup */}
      <AnimatePresence>
        {showBib && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={{ overflow: 'hidden', marginTop: 10 }}>
            <div style={{
              background: 'rgba(0,0,0,0.35)', borderRadius: 12, padding: 12, position: 'relative',
              border: '1px solid rgba(255,255,255,0.06)',
            }}>
              <pre style={{ fontSize: 10, color: 'rgba(255,255,255,0.65)', margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-all', fontFamily: 'monospace', lineHeight: 1.6 }}>
                {generateBibTeX(r)}
              </pre>
              <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); navigator.clipboard.writeText(generateBibTeX(r)); setCopied(true); setTimeout(() => setCopied(false), 1500); }} style={{
                position: 'absolute', top: 8, right: 8, padding: '5px 12px', borderRadius: 8,
                background: copied ? '#10b981' : 'rgba(255,255,255,0.08)',
                border: 'none',
                color: copied ? 'white' : 'rgba(255,255,255,0.5)',
                fontSize: 10, cursor: 'pointer',
                transition: 'all 0.2s',
              }}>
                {copied ? '已复制' : '复制'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Main Component ───────────────────────────────────────
interface Props { onClose: () => void; }

const filterInputStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.04)',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 10,
  padding: '6px 10px',
  fontSize: 11,
  color: 'white',
};

export default memo(function SearchPanel({ onClose }: Props) {
  const { capturedContent, apiKey } = useStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [meta, setMeta] = useState<SearchMeta | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [recommending, setRecommending] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>(getHistory);
  const [bookmarks, setBookmarks] = useState<string[]>(getBookmarks);
  const [yearMin, setYearMin] = useState<string>('');
  const [yearMax, setYearMax] = useState<string>('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'semantic_scholar' | 'arxiv' | 'crossref' | 'openalex'>('all');
  const [sortBy, setSortBy] = useState<'citations' | 'year'>('citations');
  const [bookmarkOnly, setBookmarkOnly] = useState(false);

  const refreshBookmarks = useCallback(() => setBookmarks(getBookmarks()), []);

  useEffect(() => {
    if (capturedContent && apiKey && recommendations.length === 0) {
      handleRecommend();
    }
  }, [capturedContent]);

  const handleRecommend = async () => {
    if (!capturedContent || !apiKey) return;
    setRecommending(true);
    try {
      const papers = await recommendPapers(apiKey, capturedContent);
      setRecommendations(papers);
      const kw = await generateSearchKeywords(apiKey, capturedContent);
      setKeywords(kw);
      if (kw.length > 0 && !query) setQuery(kw[0]);
    } catch (e) {
      console.error('推荐失败:', e);
    } finally {
      setRecommending(false);
    }
  };

  const handleSearch = async (searchQuery?: string) => {
    const q = (searchQuery || query).trim();
    if (!q) return;
    setLoading(true);
    setSearched(true);
    setShowHistory(false);
    addHistory(q);
    setHistory(getHistory());

    try {
      const { results: res, meta: m } = await smartSearch(
        q,
        'both',
        yearMin ? Number(yearMin) : undefined,
        yearMax ? Number(yearMax) : undefined,
      );
      setResults(res);
      setMeta(m);
    } catch {
      setResults([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  };

  const displayResults = useMemo(() => {
    let filtered = results;
    if (sourceFilter !== 'all') filtered = filtered.filter(r => r.source === sourceFilter);
    if (bookmarkOnly) filtered = filtered.filter(r => bookmarks.includes(r.id));
    const sorted = [...filtered];
    if (sortBy === 'citations') sorted.sort((a, b) => b.citationCount - a.citationCount || b.year - a.year);
    else sorted.sort((a, b) => b.year - a.year || b.citationCount - a.citationCount);
    return sorted;
  }, [results, sourceFilter, sortBy, bookmarkOnly, bookmarks]);

  const searchInputStyle: React.CSSProperties = {
    flex: 1, minWidth: 0,
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 14,
    padding: '11px 14px',
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    transition: 'border-color 0.2s, box-shadow 0.2s',
  };

  return (
    <PanelWrapper onClose={onClose} title="文献检索" icon="🔍" color="#3b82f6">
      <div style={{ padding: 16 }}>
        {/* ── AI Recommendations ──────────────────────────── */}
        {capturedContent && apiKey && (
          <div style={{
            background: 'linear-gradient(135deg, rgba(59,130,246,0.08), rgba(59,130,246,0.02))',
            border: '1px solid rgba(59,130,246,0.12)',
            borderRadius: 14,
            padding: 14,
            marginBottom: 14,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontSize: 12, color: '#60a5fa', fontWeight: 600 }}>AI 文献推荐</span>
              {recommending && <div style={{ width: 14, height: 14, border: '2px solid rgba(96,165,250,0.3)', borderTopColor: '#60a5fa', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />}
            </div>
            {recommendations.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {recommendations.slice(0, 3).map((paper, i) => (
                  <div key={i} style={{
                    padding: 12, borderRadius: 12,
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.04)',
                  }}>
                    <h4 style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.85)', margin: '0 0 4px 0', lineHeight: 1.4 }}>{paper.title}</h4>
                    <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.3)', margin: '0 0 4px 0' }}>{paper.authors?.slice(0, 3).join(', ')} · {paper.year}</p>
                    <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.45)', margin: '0 0 6px 0', lineHeight: 1.4 }}>{paper.abstract}</p>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {paper.source && <span style={{ fontSize: 9, padding: '2px 8px', background: 'rgba(59,130,246,0.12)', color: '#93c5fd', borderRadius: 8, border: '1px solid rgba(59,130,246,0.12)' }}>{paper.source}</span>}
                      {paper.relevance && <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.2)' }}>{paper.relevance}</span>}
                    </div>
                  </div>
                ))}
              </div>
            ) : !recommending ? <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)' }}>{!apiKey ? '请先在设置中配置 API Key' : '暂无推荐'}</p> : null}
            {capturedContent && apiKey && (
              <button onClick={handleRecommend} disabled={recommending} style={{
                width: '100%', padding: '8px 0', borderRadius: 10,
                background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.12)',
                color: '#60a5fa', fontSize: 11,
                cursor: recommending ? 'not-allowed' : 'pointer',
                opacity: recommending ? 0.5 : 1,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                marginTop: 8,
              }}>
                {recommending ? '推荐中...' : '🔄 刷新推荐'}
              </button>
            )}
          </div>
        )}

        {/* ── Keywords ────────────────────────────────────── */}
        {capturedContent && keywords.length > 0 && (
          <div style={{
            background: 'linear-gradient(135deg, rgba(16,185,129,0.08), rgba(16,185,129,0.02))',
            border: '1px solid rgba(16,185,129,0.12)',
            borderRadius: 14,
            padding: 12,
            marginBottom: 14,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span style={{ fontSize: 12, color: '#34d399', fontWeight: 600 }}>推荐搜索词</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {keywords.map((kw, i) => (
                <button key={i} onClick={() => { setQuery(kw); handleSearch(kw); }}
                  style={{
                    fontSize: 11, padding: '5px 14px',
                    background: 'rgba(16,185,129,0.12)', color: '#6ee7b7',
                    borderRadius: 20, border: '1px solid rgba(16,185,129,0.15)',
                    cursor: 'pointer', transition: 'all 0.15s',
                  }}
                >
                  {kw}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Search bar + history ────────────────────────── */}
        <div style={{ position: 'relative', display: 'flex', gap: 8, marginBottom: 10 }}>
          <input
            style={searchInputStyle}
            placeholder="搜索论文（支持模糊搜索）..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setShowHistory(true)}
            onBlur={() => setTimeout(() => setShowHistory(false), 200)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          />
          <button
            onClick={() => handleSearch()}
            disabled={loading || !query.trim()}
            className="gradient-btn"
            style={{
              padding: '11px 18px',
              background: 'linear-gradient(135deg, #3b82f6, #06b6d4)',
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            {loading ? (
              <div style={{ width: 14, height: 14, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.8s linear infinite', display: 'inline-block' }} />
            ) : (
              '🔍 搜索'
            )}
          </button>

          {/* History dropdown */}
          {showHistory && history.length > 0 && (
            <div style={{
              position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 20,
              background: 'linear-gradient(180deg, rgba(18,25,48,0.99), rgba(15,23,42,0.99))',
              borderRadius: 14, border: '1px solid rgba(255,255,255,0.08)',
              marginTop: 6, padding: 6, maxHeight: 170, overflow: 'auto',
              boxShadow: '0 12px 32px rgba(0,0,0,0.4)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 10px 6px' }}>
                <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', fontWeight: 600 }}>搜索历史</span>
                <button onClick={(e) => { e.stopPropagation(); clearHistory(); setHistory([]); }} style={{
                  background: 'none', border: 'none', fontSize: 10, color: 'rgba(255,255,255,0.25)',
                  cursor: 'pointer', padding: '2px 6px',
                }}>清除</button>
              </div>
              {history.map((h, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', padding: '7px 10px',
                  borderRadius: 10, cursor: 'pointer',
                  transition: 'background 0.15s',
                }}
                  onMouseDown={(e) => { e.preventDefault(); setQuery(h.query); handleSearch(h.query); }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                >
                  <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', marginRight: 8 }}>🕐</span>
                  <span style={{ flex: 1, fontSize: 11, color: 'rgba(255,255,255,0.6)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.query}</span>
                  <button onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); setHistory(removeHistoryItem(h.query)); }}
                    style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.15)', fontSize: 12, cursor: 'pointer', padding: 2 }}>✕</button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Hot tags ─────────────────────────────────────── */}
        {!searched && !capturedContent && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
            {['Transformer', 'LLM', 'Diffusion', 'GPT', 'NeRF', 'CLIP', 'GAN', 'ViT', 'MoE', 'RLHF'].map((kw) => (
              <button key={kw} onClick={() => { setQuery(kw); handleSearch(kw); }}
                style={{
                  fontSize: 11, padding: '5px 14px',
                  background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.35)',
                  borderRadius: 20, border: '1px solid rgba(255,255,255,0.06)',
                  cursor: 'pointer', transition: 'all 0.15s',
                }}
              >
                {kw}
              </button>
            ))}
          </div>
        )}

        {/* ── Filter bar ───────────────────────────────────── */}
        {searched && (
          <div style={{
            display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12, alignItems: 'center',
            padding: 10, borderRadius: 12,
            background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)',
          }}>
            <input style={{ width: 56, ...filterInputStyle }} placeholder="年" value={yearMin} onChange={(e) => setYearMin(e.target.value)} />
            <span style={{ color: 'rgba(255,255,255,0.2)', fontSize: 11 }}>-</span>
            <input style={{ width: 56, ...filterInputStyle }} placeholder="年" value={yearMax} onChange={(e) => setYearMax(e.target.value)} />
            <button onClick={() => handleSearch()} style={{
              fontSize: 11, padding: '6px 12px', borderRadius: 8,
              background: 'rgba(59,130,246,0.12)', border: '1px solid rgba(59,130,246,0.15)',
              color: '#60a5fa', cursor: 'pointer', fontWeight: 500,
            }}>筛选</button>

            <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value as any)}
              style={{ ...filterInputStyle, cursor: 'pointer', color: 'white' }}>
              <option value="all" style={{ background: '#1e293b' }}>全部来源</option>
              <option value="semantic_scholar" style={{ background: '#1e293b' }}>Semantic Scholar</option>
              <option value="arxiv" style={{ background: '#1e293b' }}>arXiv</option>
              <option value="crossref" style={{ background: '#1e293b' }}>CrossRef</option>
              <option value="openalex" style={{ background: '#1e293b' }}>OpenAlex</option>
            </select>

            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)}
              style={{ ...filterInputStyle, cursor: 'pointer', color: 'white' }}>
              <option value="citations" style={{ background: '#1e293b' }}>按引用排序</option>
              <option value="year" style={{ background: '#1e293b' }}>按年份排序</option>
            </select>

            <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'rgba(255,255,255,0.35)', cursor: 'pointer', fontWeight: 500 }}>
              <input type="checkbox" checked={bookmarkOnly} onChange={(e) => setBookmarkOnly(e.target.checked)} style={{ accentColor: '#fbbf24', width: 13, height: 13 }} />
              仅收藏
            </label>
          </div>
        )}

        {/* ── API errors ───────────────────────────────────── */}
        {meta && meta.errors.length > 0 && (
          <div style={{
            padding: '10px 14px',
            borderRadius: 12,
            background: 'rgba(239,68,68,0.08)',
            border: '1px solid rgba(239,68,68,0.15)',
            marginBottom: 12,
          }}>
            {meta.errors.map((err, i) => (
              <div key={i} style={{ fontSize: 11, color: '#fca5a5', display: 'flex', alignItems: 'flex-start', gap: 6, lineHeight: 1.5 }}>
                <span style={{ flexShrink: 0, marginTop: 1 }}>⚠️</span>
                <span>{err}</span>
              </div>
            ))}
          </div>
        )}

        {/* ── Meta info ────────────────────────────────────── */}
        {meta && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)' }}>
              搜索 "{meta.queryUsed}" · {displayResults.length} 条结果
              {meta.expanded && <span style={{ color: '#fbbf24', marginLeft: 4, fontWeight: 500 }}>（已扩展搜索范围）</span>}
            </span>
            {meta.sourceCounts.semantic_scholar > 0 && <span style={{ fontSize: 10, padding: '3px 8px', borderRadius: 8, background: 'rgba(59,130,246,0.1)', color: '#93c5fd', border: '1px solid rgba(59,130,246,0.12)' }}>SS {meta.sourceCounts.semantic_scholar}</span>}
            {meta.sourceCounts.arxiv > 0 && <span style={{ fontSize: 10, padding: '3px 8px', borderRadius: 8, background: 'rgba(16,185,129,0.1)', color: '#6ee7b7', border: '1px solid rgba(16,185,129,0.12)' }}>arXiv {meta.sourceCounts.arxiv}</span>}
            {meta.sourceCounts.crossref > 0 && <span style={{ fontSize: 10, padding: '3px 8px', borderRadius: 8, background: 'rgba(245,158,11,0.1)', color: '#fcd34d', border: '1px solid rgba(245,158,11,0.12)' }}>CrossRef {meta.sourceCounts.crossref}</span>}
            {meta.sourceCounts.openalex > 0 && <span style={{ fontSize: 10, padding: '3px 8px', borderRadius: 8, background: 'rgba(139,92,246,0.1)', color: '#c4b5fd', border: '1px solid rgba(139,92,246,0.12)' }}>OA {meta.sourceCounts.openalex}</span>}
          </div>
        )}

        {/* ── Results ──────────────────────────────────────── */}
        {searched && (
          <div style={{ marginBottom: 16 }}>
            {loading ? (
              <div>
                <SkeletonItem /><SkeletonItem /><SkeletonItem />
              </div>
            ) : displayResults.length > 0 ? (
              <div style={{ maxHeight: 360, overflow: 'auto' }}>
                {displayResults.map((r, i) => (
                  <motion.div key={`${r.id}_${i}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                    <ResultCard
                      r={r}
                      bookmarks={bookmarks}
                      onToggleBmark={() => { toggleBookmark(r.id); refreshBookmarks(); }}
                      onCopyBib={() => navigator.clipboard.writeText(generateBibTeX(r))}
                    />
                  </motion.div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '36px 0' }}>
                <div style={{ fontSize: 40, marginBottom: 12, opacity: 0.3 }}>📄</div>
                <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.3)', margin: '0 0 6px 0', fontWeight: 500 }}>未找到匹配文献</p>
                {meta?.expanded && <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.18)', margin: 0 }}>已尝试扩展搜索范围，仍无结果</p>}
                <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.18)', margin: '8px 0 0 0' }}>
                  试试更简短的关键词，或使用英文搜索
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </PanelWrapper>
  );
});
