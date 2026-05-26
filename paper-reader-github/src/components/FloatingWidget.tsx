import { useState, useEffect, useCallback, memo } from 'react';
import { motion } from 'framer-motion';
import { useStore } from '../stores/useStore';
import PetCharacter from './PetCharacter';

const MENUS = [
  { key: 'search', label: '文献检索', desc: '搜索 arXiv & Semantic Scholar', icon: '🔍', color: '#3b82f6' },
  { key: 'translate', label: '翻译', desc: '多语言 AI 翻译', icon: '🌐', color: '#8b5cf6' },
  { key: 'knowledge', label: '知识库', desc: '提取与管理学术概念', icon: '📚', color: '#10b981' },
  { key: 'notes', label: '笔记', desc: 'Markdown 笔记与 AI 建议', icon: '📝', color: '#f59e0b' },
  { key: 'settings', label: '设置', desc: 'API 配置与偏好', icon: '⚙️', color: '#6b7280' },
];

interface FloatingWidgetProps {
  onSelectPanel: (panel: string) => void;
}

export default memo(function FloatingWidget({ onSelectPanel }: FloatingWidgetProps) {
  const { capturedContent } = useStore();
  const [isOpen, setIsOpen] = useState(false);
  const [hoveredMenu, setHoveredMenu] = useState<string | null>(null);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    window.electronAPI?.collapse();
  }, []);

  const handleSelectMenu = useCallback((key: string) => {
    onSelectPanel(key);
  }, [onSelectPanel]);

  useEffect(() => {
    window.electronAPI?.onExpand(() => setIsOpen(true));
    window.electronAPI?.onCollapse(() => setIsOpen(false));
    return () => {
      window.electronAPI?.removeExpandListener();
      window.electronAPI?.removeCollapseListener();
    };
  }, []);

  if (!isOpen) {
    return <PetCharacter capturedContent={capturedContent} />;
  }

  return (
    <div style={{
      width: '100%',
      height: '100%',
      background: 'linear-gradient(180deg, rgba(18,25,48,0.99) 0%, rgba(15,23,42,0.98) 100%)',
      borderRadius: 16,
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      boxShadow: '0 24px 64px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.04)',
      position: 'relative',
    }}>
      {/* Top accent glow */}
      <div style={{
        position: 'absolute',
        top: -40,
        left: '20%',
        width: '60%',
        height: 80,
        background: 'radial-gradient(ellipse, rgba(107,63,160,0.25) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      {/* Header */}
      <div style={{
        padding: '18px 18px 14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
        background: 'linear-gradient(180deg, rgba(255,255,255,0.03) 0%, transparent 100%)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 38,
            height: 38,
            borderRadius: 12,
            background: 'linear-gradient(135deg, #6b3fa0, #9b6ec7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 18,
            boxShadow: '0 4px 16px rgba(107,63,160,0.35)',
          }}>
            👾
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'rgba(255,255,255,0.95)', letterSpacing: -0.01 }}>Paper Reader</div>
            <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', marginTop: 2, letterSpacing: 0.02 }}>论文阅读助手 v1.5.0</div>
          </div>
        </div>
        <button
          onClick={handleClose}
          style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: 10,
            width: 32,
            height: 32,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: 'rgba(255,255,255,0.35)',
            fontSize: 14,
            transition: 'all 0.2s',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = 'rgba(255,255,255,0.08)';
            e.currentTarget.style.color = 'rgba(255,255,255,0.8)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = 'rgba(255,255,255,0.04)';
            e.currentTarget.style.color = 'rgba(255,255,255,0.35)';
          }}
        >
          ✕
        </button>
      </div>

      {/* Clipboard indicator */}
      {capturedContent && (
        <div style={{
          margin: '10px 14px 0',
          padding: '10px 14px',
          borderRadius: 12,
          background: 'linear-gradient(135deg, rgba(74,222,128,0.08), rgba(74,222,128,0.03))',
          border: '1px solid rgba(74,222,128,0.12)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <div style={{
              width: 8, height: 8, borderRadius: '50%',
              background: '#4ade80',
              boxShadow: '0 0 8px rgba(74,222,128,0.5)',
            }} />
            <span style={{ fontSize: 11, color: 'rgba(74,222,128,0.85)', fontWeight: 600 }}>已捕获内容</span>
          </div>
          <p style={{
            fontSize: 11,
            color: 'rgba(255,255,255,0.45)',
            margin: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            lineHeight: 1.4,
          }}>
            {capturedContent.substring(0, 120)}...
          </p>
        </div>
      )}

      {/* Menu items */}
      <div style={{ flex: 1, padding: '10px 10px', overflow: 'auto' }}>
        {MENUS.map((item) => {
          const isHovered = hoveredMenu === item.key;
          return (
            <motion.button
              key={item.key}
              onClick={() => handleSelectMenu(item.key)}
              onMouseEnter={() => setHoveredMenu(item.key)}
              onMouseLeave={() => setHoveredMenu(null)}
              whileHover={{ scale: 1.01 }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '14px',
                marginBottom: 6,
                borderRadius: 14,
                background: isHovered
                  ? `linear-gradient(135deg, ${item.color}12, ${item.color}06)`
                  : 'transparent',
                border: isHovered
                  ? `1px solid ${item.color}20`
                  : '1px solid transparent',
                cursor: 'pointer',
                textAlign: 'left' as const,
                transition: 'all 0.2s',
              }}
            >
              <div style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: isHovered
                  ? `linear-gradient(135deg, ${item.color}30, ${item.color}15)`
                  : `${item.color}18`,
                border: isHovered
                  ? `1px solid ${item.color}40`
                  : `1px solid ${item.color}15`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 19,
                boxShadow: isHovered ? `0 0 16px ${item.color}20` : 'none',
                transition: 'all 0.2s',
              }}>
                {item.icon}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: isHovered ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.8)',
                  transition: 'color 0.2s',
                }}>{item.label}</div>
                <div style={{
                  fontSize: 10,
                  color: isHovered ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.25)',
                  marginTop: 2,
                  transition: 'color 0.2s',
                }}>{item.desc}</div>
              </div>
              <motion.div
                animate={{ x: isHovered ? 2 : 0 }}
                transition={{ duration: 0.15 }}
              >
                <svg width="16" height="16" fill="none" viewBox="0 0 24 24"
                  stroke={isHovered ? item.color : 'rgba(255,255,255,0.15)'}
                  style={{ transition: 'stroke 0.2s' }}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </motion.div>
            </motion.button>
          );
        })}
      </div>

      {/* Footer */}
      <div style={{
        padding: '12px 16px',
        borderTop: '1px solid rgba(255,255,255,0.05)',
        textAlign: 'center',
        background: 'linear-gradient(180deg, transparent 0%, rgba(255,255,255,0.01) 100%)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <kbd style={{
            fontSize: 10,
            color: 'rgba(255,255,255,0.3)',
            background: 'rgba(255,255,255,0.06)',
            padding: '2px 8px',
            borderRadius: 6,
            border: '1px solid rgba(255,255,255,0.08)',
            fontFamily: 'inherit',
          }}>Ctrl+Shift+P</kbd>
          <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.2)' }}>显示/隐藏</span>
        </div>
      </div>
    </div>
  );
});
