import { useState, useMemo, useEffect, memo } from 'react';
import { motion } from 'framer-motion';
import { extractKnowledge, explainConcept } from '../services/deepseek';
import { useStore } from '../stores/useStore';
import PanelWrapper from './PanelWrapper';
import type { Concept } from '../types';

interface Props {
  onClose: () => void;
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: 'rgba(255,255,255,0.04)',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 12,
  padding: '10px 12px',
  fontSize: 12,
  color: 'white',
  transition: 'border-color 0.2s, box-shadow 0.2s',
};

export default memo(function KnowledgePanel({ onClose }: Props) {
  const { concepts, addConcept, removeConcept, updateConcept, capturedContent, apiKey } = useStore();
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ name: '', definition: '', category: '', tags: '' });
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [extractedConcepts, setExtractedConcepts] = useState<Array<{ name: string; definition: string; category: string }>>([]);
  const [extracting, setExtracting] = useState(false);
  const [explaining, setExplaining] = useState<string | null>(null);
  const [explanation, setExplanation] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (capturedContent && apiKey && extractedConcepts.length === 0) {
      handleExtract();
    }
  }, [capturedContent]);

  const handleExtract = async () => {
    if (!capturedContent || !apiKey) return;
    setExtracting(true);
    try {
      const concepts = await extractKnowledge(apiKey, capturedContent);
      setExtractedConcepts(concepts);
    } catch (e) {
      console.error('提取知识点失败:', e);
    } finally {
      setExtracting(false);
    }
  };

  const handleAutoAdd = async (concept: { name: string; definition: string; category: string }) => {
    if (adding) return;
    setAdding(true);
    try {
      const newConcept: Concept = {
        id: crypto.randomUUID(),
        name: concept.name,
        definition: concept.definition,
        category: concept.category,
        relatedPaperIds: [],
        tags: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await addConcept(newConcept);
      setExtractedConcepts(prev => prev.filter(c => c.name !== concept.name));
    } catch (e) {
      console.error('添加概念失败:', e);
    } finally {
      setAdding(false);
    }
  };

  const handleExplain = async (conceptName: string) => {
    if (!apiKey) return;
    setExplaining(conceptName);
    setExplanation('');
    try {
      const result = await explainConcept(apiKey, conceptName);
      setExplanation(result);
    } catch (e) {
      setExplanation('解释失败，请检查 API 配置');
    } finally {
      setExplaining(null);
    }
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) return;
    try {
      if (editingId) {
        await updateConcept(editingId, {
          name: form.name,
          definition: form.definition,
          category: form.category,
          tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
          updatedAt: Date.now(),
        });
      } else {
        const concept: Concept = {
          id: crypto.randomUUID(),
          name: form.name,
          definition: form.definition,
          category: form.category,
          relatedPaperIds: [],
          tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        await addConcept(concept);
      }
      setShowForm(false);
      setEditingId(null);
      setForm({ name: '', definition: '', category: '', tags: '' });
    } catch (e) {
      console.error('保存概念失败:', e);
    }
  };

  const handleEdit = (c: Concept) => {
    setEditingId(c.id);
    setForm({ name: c.name, definition: c.definition, category: c.category, tags: c.tags.join(', ') });
    setShowForm(true);
  };

  const filtered = useMemo(
    () => concepts.filter(c =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.definition.toLowerCase().includes(search.toLowerCase()) ||
      c.category.toLowerCase().includes(search.toLowerCase())
    ),
    [concepts, search]
  );

  return (
    <PanelWrapper onClose={onClose} title="知识库" icon="📚" color="#10b981">
      <div style={{ padding: 16 }}>
        {/* AI extracted concepts */}
        {capturedContent && apiKey && (
          <div style={{
            background: 'linear-gradient(135deg, rgba(16,185,129,0.08), rgba(16,185,129,0.02))',
            border: '1px solid rgba(16,185,129,0.12)',
            borderRadius: 14,
            padding: 14,
            marginBottom: 16,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontSize: 12, color: '#34d399', fontWeight: 600 }}>AI 提取知识点</span>
              {extracting && <div style={{ width: 14, height: 14, border: '2px solid rgba(52,211,153,0.3)', borderTopColor: '#34d399', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />}
            </div>
            {extractedConcepts.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {extractedConcepts.map((c, i) => (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'flex-start', gap: 10, padding: 12,
                    borderRadius: 12,
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(255,255,255,0.04)',
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 13, fontWeight: 500, color: 'rgba(255,255,255,0.85)' }}>{c.name}</span>
                        {c.category && <span style={{ fontSize: 10, padding: '2px 8px', background: 'rgba(16,185,129,0.15)', color: '#6ee7b7', borderRadius: 10, border: '1px solid rgba(16,185,129,0.15)' }}>{c.category}</span>}
                      </div>
                      <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', margin: '4px 0 0 0', lineHeight: 1.5 }}>{c.definition}</p>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleAutoAdd(c); }}
                      disabled={adding}
                      style={{
                        width: 34, height: 34, borderRadius: 10,
                        background: adding ? 'rgba(16,185,129,0.08)' : 'rgba(16,185,129,0.15)',
                        border: '1px solid rgba(16,185,129,0.25)',
                        cursor: adding ? 'not-allowed' : 'pointer',
                        color: '#34d399', fontSize: 18,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        opacity: adding ? 0.5 : 1,
                        transition: 'all 0.2s',
                      }}
                    >
                      {adding ? '...' : '+'}
                    </button>
                  </div>
                ))}
              </div>
            ) : !extracting ? (
              <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.25)' }}>{!apiKey ? '请先在设置中配置 API' : '暂无提取结果'}</p>
            ) : null}
          </div>
        )}

        {/* Search + add button */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', fontSize: 12, color: 'rgba(255,255,255,0.2)', pointerEvents: 'none' }}>🔍</span>
            <input
              style={{ ...inputStyle, paddingLeft: 34 }}
              placeholder="搜索概念..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            onClick={() => { setEditingId(null); setForm({ name: '', definition: '', category: '', tags: '' }); setShowForm(true); }}
            className="gradient-btn"
            style={{
              padding: '10px 16px',
              background: 'linear-gradient(135deg, #10b981, #14b8a6)',
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span style={{ fontSize: 16 }}>+</span> 添加
          </button>
        </div>

        {/* Manual add form */}
        {showForm && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} style={{
            background: 'linear-gradient(135deg, rgba(255,255,255,0.04), rgba(255,255,255,0.02))',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: 14,
            padding: 14,
            marginBottom: 16,
            overflow: 'hidden',
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <input style={inputStyle} placeholder="概念名称 *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <input style={inputStyle} placeholder="分类" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
              <textarea style={{ ...inputStyle, height: 80, resize: 'none' }} placeholder="定义与解释" value={form.definition} onChange={(e) => setForm({ ...form, definition: e.target.value })} />
              <input style={inputStyle} placeholder="标签，逗号分隔" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => { setShowForm(false); setEditingId(null); }} style={{
                  flex: 1, padding: '10px 0', borderRadius: 10,
                  background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)',
                  color: 'rgba(255,255,255,0.5)', fontSize: 12, cursor: 'pointer',
                }}>取消</button>
                <button onClick={handleSubmit} disabled={!form.name.trim()} className="gradient-btn" style={{
                  flex: 1, padding: '10px 0',
                  background: form.name.trim() ? 'linear-gradient(135deg, #10b981, #14b8a6)' : 'rgba(255,255,255,0.06)',
                  fontSize: 12,
                }}>{editingId ? '更新' : '保存'}</button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Concept list */}
        <div style={{ maxHeight: 350, overflow: 'auto' }}>
          {filtered.length === 0 && !showForm ? (
            <div style={{ textAlign: 'center', padding: '32px 0' }}>
              <div style={{ fontSize: 32, marginBottom: 8, opacity: 0.3 }}>📚</div>
              <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.3)', margin: 0 }}>还没有概念</p>
              <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.18)', margin: '4px 0 0 0' }}>点击上方按钮添加</p>
            </div>
          ) : (
            filtered.map((c) => (
              <div key={c.id} style={{
                background: 'linear-gradient(135deg, rgba(255,255,255,0.04), rgba(255,255,255,0.02))',
                borderRadius: 14,
                border: '1px solid rgba(255,255,255,0.05)',
                padding: 14,
                marginBottom: 8,
                transition: 'border-color 0.2s',
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.85)', margin: 0 }}>{c.name}</h4>
                    {c.category && <span style={{ fontSize: 10, padding: '2px 8px', background: 'rgba(16,185,129,0.12)', color: '#6ee7b7', borderRadius: 10, marginTop: 4, display: 'inline-block', border: '1px solid rgba(16,185,129,0.12)' }}>{c.category}</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button onClick={() => handleExplain(c.name)} style={{
                      width: 30, height: 30, borderRadius: 8,
                      background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)',
                      cursor: 'pointer', color: 'rgba(255,255,255,0.3)', fontSize: 12,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }} title="解释">📖</button>
                    <button onClick={() => handleEdit(c)} style={{
                      width: 30, height: 30, borderRadius: 8,
                      background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)',
                      cursor: 'pointer', color: 'rgba(255,255,255,0.3)', fontSize: 12,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }} title="编辑">✏️</button>
                    <button onClick={() => removeConcept(c.id)} style={{
                      width: 30, height: 30, borderRadius: 8,
                      background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)',
                      cursor: 'pointer', color: 'rgba(255,255,255,0.3)', fontSize: 12,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }} title="删除">🗑️</button>
                  </div>
                </div>
                {c.definition && <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', margin: '8px 0 0 0', lineHeight: 1.5 }}>{c.definition}</p>}
                {c.tags.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
                    {c.tags.map((t) => <span key={t} style={{ fontSize: 10, padding: '3px 8px', background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.3)', borderRadius: 10, border: '1px solid rgba(255,255,255,0.04)' }}>{t}</span>)}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Refresh button */}
        {capturedContent && apiKey && (
          <button
            onClick={handleExtract}
            disabled={extracting}
            style={{
              width: '100%',
              padding: '10px 0',
              borderRadius: 12,
              background: 'rgba(16,185,129,0.08)',
              border: '1px solid rgba(16,185,129,0.12)',
              color: '#34d399',
              fontSize: 12,
              cursor: extracting ? 'not-allowed' : 'pointer',
              opacity: extracting ? 0.5 : 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              marginTop: 12,
            }}
          >
            {extracting ? '提取中...' : '🔄 刷新提取'}
          </button>
        )}

        {/* Explanation modal */}
        {explanation && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={() => setExplanation('')}
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 100 }}>
            <div onClick={e => e.stopPropagation()} style={{
              width: '100%', maxWidth: 380, borderRadius: 18, padding: 18,
              background: 'linear-gradient(180deg, rgba(18,25,48,0.99), rgba(15,23,42,0.98))',
              border: '1px solid rgba(255,255,255,0.08)',
              boxShadow: '0 24px 48px rgba(0,0,0,0.5)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <span style={{ fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.9)' }}>概念解释</span>
                <button onClick={() => setExplanation('')} style={{
                  width: 28, height: 28, borderRadius: 8,
                  background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)',
                  cursor: 'pointer', color: 'rgba(255,255,255,0.4)', fontSize: 14,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>✕</button>
              </div>
              <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)', lineHeight: 1.7, margin: 0 }}>{explanation}</p>
            </div>
          </motion.div>
        )}
      </div>
    </PanelWrapper>
  );
});
