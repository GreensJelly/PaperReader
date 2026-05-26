import { useState, useMemo, useEffect, memo } from 'react';
import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { suggestNotes } from '../services/deepseek';
import { useStore } from '../stores/useStore';
import PanelWrapper from './PanelWrapper';
import type { Note } from '../types';

interface Props {
  onClose: () => void;
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: 'rgba(255,255,255,0.04)',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 12,
  padding: '10px 12px',
  fontSize: 13,
  color: 'white',
  transition: 'border-color 0.2s, box-shadow 0.2s',
};

export default memo(function NotesPanel({ onClose }: Props) {
  const { notes, addNote, removeNote, updateNote, capturedContent, apiKey } = useStore();
  const [search, setSearch] = useState('');
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [preview, setPreview] = useState(false);
  const [tags, setTags] = useState('');
  const [suggestions, setSuggestions] = useState<Array<{ title: string; content: string; tags: string[] }>>([]);
  const [generating, setGenerating] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (capturedContent && apiKey && suggestions.length === 0 && !editingNote) {
      generateNotes();
    }
  }, [capturedContent]);

  const generateNotes = async () => {
    if (!capturedContent || !apiKey) return;
    setGenerating(true);
    try {
      const result = await suggestNotes(apiKey, capturedContent);
      setSuggestions(result);
    } catch (e) {
      console.error('生成笔记建议失败:', e);
    } finally {
      setGenerating(false);
    }
  };

  const handleQuickAdd = async (note: { title: string; content: string; tags: string[] }) => {
    if (adding) return;
    setAdding(true);
    try {
      await addNote({ id: crypto.randomUUID(), title: note.title, content: note.content, tags: note.tags, createdAt: Date.now(), updatedAt: Date.now() });
      setSuggestions(prev => prev.filter(n => n.title !== note.title));
    } catch (e) {
      console.error('添加笔记失败:', e);
    } finally {
      setAdding(false);
    }
  };

  const openNote = (note?: Note) => {
    if (note) {
      setEditingNote(note);
      setTitle(note.title);
      setContent(note.content);
      setTags(note.tags?.join(', ') || '');
    } else {
      setEditingNote({ id: '' } as Note);
      setTitle('');
      setContent(capturedContent || '');
      setTags('');
    }
    setPreview(false);
  };

  const handleSave = async () => {
    if (!title.trim() && !content.trim()) return;
    try {
      if (editingNote?.id) {
        await updateNote(editingNote.id, { title: title || '未命名笔记', content, tags: tags.split(',').map(t => t.trim()).filter(Boolean), updatedAt: Date.now() });
      } else {
        await addNote({ id: crypto.randomUUID(), title: title || '未命名笔记', content, tags: tags.split(',').map(t => t.trim()).filter(Boolean), createdAt: Date.now(), updatedAt: Date.now() });
      }
      setEditingNote(null); setContent(''); setTitle(''); setTags('');
    } catch (e) {
      console.error('保存笔记失败:', e);
    }
  };

  const filtered = useMemo(() => notes.filter(n => n.title.toLowerCase().includes(search.toLowerCase()) || n.content.toLowerCase().includes(search.toLowerCase())), [notes, search]);

  return (
    <PanelWrapper onClose={onClose} title="笔记" icon="📝" color="#f59e0b">
      <div style={{ padding: 16 }}>
        {editingNote === null ? (
          <>
            {/* AI suggestions */}
            {capturedContent && apiKey && (
              <div style={{
                background: 'linear-gradient(135deg, rgba(245,158,11,0.08), rgba(245,158,11,0.02))',
                border: '1px solid rgba(245,158,11,0.12)',
                borderRadius: 14,
                padding: 14,
                marginBottom: 16,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <span style={{ fontSize: 12, color: '#fbbf24', fontWeight: 600 }}>AI 笔记建议</span>
                  {generating && <div style={{ width: 14, height: 14, border: '2px solid rgba(251,191,36,0.3)', borderTopColor: '#fbbf24', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />}
                </div>

                {suggestions.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {suggestions.map((note, i) => (
                      <div key={i} style={{
                        padding: 12, borderRadius: 12,
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid rgba(255,255,255,0.04)',
                      }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                          <div style={{ flex: 1 }}>
                            <h4 style={{ fontSize: 13, fontWeight: 500, color: 'rgba(255,255,255,0.85)', margin: 0 }}>{note.title}</h4>
                            <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', margin: '4px 0 0 0', lineHeight: 1.5 }}>{note.content.substring(0, 100)}...</p>
                            {note.tags.length > 0 && (
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
                                {note.tags.map((t, j) => <span key={j} style={{ fontSize: 10, padding: '2px 8px', background: 'rgba(245,158,11,0.12)', color: '#fcd34d', borderRadius: 10, border: '1px solid rgba(245,158,11,0.12)' }}>{t}</span>)}
                              </div>
                            )}
                          </div>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleQuickAdd(note); }}
                            disabled={adding}
                            style={{
                              width: 34, height: 34, borderRadius: 10,
                              background: adding ? 'rgba(245,158,11,0.08)' : 'rgba(245,158,11,0.15)',
                              border: '1px solid rgba(245,158,11,0.25)',
                              cursor: adding ? 'not-allowed' : 'pointer',
                              color: '#fbbf24', fontSize: 18,
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              opacity: adding ? 0.5 : 1,
                            }}
                          >
                            {adding ? '...' : '+'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : !generating ? (
                  <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)' }}>{!apiKey ? '请先在设置中配置 API' : '暂无建议'}</p>
                ) : null}

                <button
                  onClick={generateNotes}
                  disabled={generating}
                  style={{
                    width: '100%', padding: '8px 0', borderRadius: 10,
                    background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.12)',
                    color: '#fbbf24', fontSize: 11,
                    cursor: generating ? 'not-allowed' : 'pointer',
                    opacity: generating ? 0.5 : 1,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
                    marginTop: 8,
                  }}
                >
                  {generating ? '生成中...' : '🔄 刷新建议'}
                </button>
              </div>
            )}

            {/* Search + new */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              <div style={{ flex: 1, position: 'relative' }}>
                <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 12, color: 'rgba(255,255,255,0.2)', pointerEvents: 'none' }}>🔍</span>
                <input style={{ ...inputStyle, paddingLeft: 34 }} placeholder="搜索笔记..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
              <button
                onClick={() => openNote()}
                className="gradient-btn"
                style={{
                  padding: '10px 16px',
                  background: 'linear-gradient(135deg, #f59e0b, #f97316)',
                  fontSize: 13,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <span style={{ fontSize: 16 }}>+</span> 新建
              </button>
            </div>

            {/* Note list */}
            <div style={{ maxHeight: 350, overflow: 'auto' }}>
              {filtered.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '32px 0' }}>
                  <div style={{ fontSize: 32, marginBottom: 8, opacity: 0.3 }}>📝</div>
                  <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.3)', margin: 0 }}>还没有笔记</p>
                  <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.18)', margin: '4px 0 0 0' }}>点击上方按钮新建</p>
                </div>
              ) : (
                filtered.map((n) => (
                  <button key={n.id} onClick={() => openNote(n)} style={{
                    width: '100%', textAlign: 'left',
                    background: 'linear-gradient(135deg, rgba(255,255,255,0.04), rgba(255,255,255,0.02))',
                    borderRadius: 14, border: '1px solid rgba(255,255,255,0.05)',
                    padding: 14, marginBottom: 8, cursor: 'pointer',
                    transition: 'border-color 0.2s',
                  }}>
                    <h4 style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.85)', margin: '0 0 4px 0' }}>{n.title}</h4>
                    <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', margin: '0 0 8px 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{n.content}</p>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {n.tags?.slice(0, 3).map((t) => <span key={t} style={{ fontSize: 10, padding: '3px 8px', background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.3)', borderRadius: 10, border: '1px solid rgba(255,255,255,0.04)' }}>{t}</span>)}
                      </div>
                      <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.18)' }}>{new Date(n.updatedAt).toLocaleDateString('zh-CN')}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </>
        ) : (
          <>
            {/* Editor toolbar */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14,
              padding: 6, borderRadius: 12,
              background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)',
            }}>
              <button onClick={() => { setEditingNote(null); setContent(''); setTitle(''); setTags(''); }} style={{
                width: 30, height: 30, borderRadius: 8,
                background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)',
                cursor: 'pointer', color: 'rgba(255,255,255,0.4)', fontSize: 14,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>←</button>

              <div style={{ display: 'flex', gap: 2, background: 'rgba(255,255,255,0.04)', borderRadius: 8, padding: 2 }}>
                <button onClick={() => setPreview(false)} style={{
                  padding: '5px 14px', borderRadius: 7,
                  background: !preview ? '#f59e0b' : 'transparent',
                  color: !preview ? 'white' : 'rgba(255,255,255,0.35)',
                  fontSize: 11, fontWeight: !preview ? 600 : 400,
                  border: 'none', cursor: 'pointer',
                  transition: 'all 0.15s',
                }}>编辑</button>
                <button onClick={() => setPreview(true)} style={{
                  padding: '5px 14px', borderRadius: 7,
                  background: preview ? '#f59e0b' : 'transparent',
                  color: preview ? 'white' : 'rgba(255,255,255,0.35)',
                  fontSize: 11, fontWeight: preview ? 600 : 400,
                  border: 'none', cursor: 'pointer',
                  transition: 'all 0.15s',
                }}>预览</button>
              </div>

              <div style={{ flex: 1 }} />

              {editingNote?.id && (
                <button onClick={() => { removeNote(editingNote.id); setEditingNote(null); setContent(''); setTitle(''); setTags(''); }}
                  style={{
                    fontSize: 11, color: '#f87171', background: 'rgba(239,68,68,0.08)',
                    border: '1px solid rgba(239,68,68,0.15)', borderRadius: 8,
                    cursor: 'pointer', padding: '5px 10px',
                  }}>删除</button>
              )}
              <button onClick={handleSave} className="gradient-btn" style={{
                padding: '6px 16px',
                background: 'linear-gradient(135deg, #f59e0b, #f97316)',
                fontSize: 11,
              }}>保存</button>
            </div>

            {!preview ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <input style={inputStyle} placeholder="笔记标题 *" value={title} onChange={(e) => setTitle(e.target.value)} />
                <input style={inputStyle} placeholder="标签，逗号分隔" value={tags} onChange={(e) => setTags(e.target.value)} />
                <textarea
                  style={{ ...inputStyle, height: 200, resize: 'none', fontFamily: 'monospace', lineHeight: 1.6 }}
                  placeholder="输入内容，支持 Markdown..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                />
              </div>
            ) : (
              <div style={{
                background: 'rgba(255,255,255,0.03)', borderRadius: 14,
                border: '1px solid rgba(255,255,255,0.05)',
                padding: 16, maxHeight: 350, overflow: 'auto',
              }} className="markdown-body">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{`# ${title || '未命名'}\n\n${content}`}</ReactMarkdown>
              </div>
            )}
          </>
        )}
      </div>
    </PanelWrapper>
  );
});
