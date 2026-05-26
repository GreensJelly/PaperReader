import { useState, memo } from 'react';
import { useStore } from '../stores/useStore';
import PanelWrapper from './PanelWrapper';

interface Props {
  onClose: () => void;
}

const SCALES = [
  { value: 0.75, label: '小' },
  { value: 1, label: '中' },
  { value: 1.25, label: '大' },
];

const sectionStyle: React.CSSProperties = {
  background: 'linear-gradient(135deg, rgba(255,255,255,0.04), rgba(255,255,255,0.02))',
  border: '1px solid rgba(255,255,255,0.05)',
  borderRadius: 14,
  padding: 16,
  marginBottom: 16,
};

const sectionTitleStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  color: 'rgba(255,255,255,0.85)',
  margin: '0 0 6px 0',
};

const sectionDescStyle: React.CSSProperties = {
  fontSize: 11,
  color: 'rgba(255,255,255,0.3)',
  margin: '0 0 14px 0',
  lineHeight: 1.5,
};

export default memo(function SettingsPanel({ onClose }: Props) {
  const { apiKey, setApiKey, petScale, setPetScale } = useStore();
  const [keyInput, setKeyInput] = useState(apiKey);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setApiKey(keyInput);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleClear = async () => {
    if (!confirm('确定要清除所有本地数据吗？')) return;
    indexedDB.deleteDatabase('PaperReaderDB').onsuccess = () => window.location.reload();
  };

  return (
    <PanelWrapper onClose={onClose} title="设置" icon="⚙️" color="#6b7280">
      <div style={{ padding: 16 }}>
        {/* API Config */}
        <div style={sectionStyle}>
          <h4 style={sectionTitleStyle}>API 配置</h4>
          <p style={sectionDescStyle}>配置 DeepSeek API Key 以启用智能辅助功能</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="password"
              style={{
                flex: 1,
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: 12,
                padding: '11px 14px',
                fontSize: 12,
                color: 'white',
                transition: 'border-color 0.2s, box-shadow 0.2s',
              }}
              placeholder="输入 API Key..."
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              onFocus={e => { e.target.style.borderColor = 'rgba(99,102,241,0.4)'; e.target.style.boxShadow = '0 0 0 3px rgba(99,102,241,0.1)'; }}
              onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.08)'; e.target.style.boxShadow = 'none'; }}
            />
            <button
              onClick={handleSave}
              className="gradient-btn"
              style={{
                padding: '11px 18px',
                background: saved ? '#10b981' : 'linear-gradient(135deg, #3b82f6, #6366f1)',
                fontSize: 12,
                whiteSpace: 'nowrap',
              }}
            >
              {saved ? '✓ 已保存' : '保存'}
            </button>
          </div>
          <a
            href="https://platform.deepseek.com/"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              marginTop: 10,
              fontSize: 11,
              color: '#60a5fa',
              textDecoration: 'none',
              padding: '4px 10px',
              borderRadius: 8,
              background: 'rgba(59,130,246,0.08)',
              border: '1px solid rgba(59,130,246,0.12)',
              transition: 'all 0.2s',
            }}
          >
            获取 API Key →
          </a>
        </div>

        {/* Pet Scale */}
        <div style={sectionStyle}>
          <h4 style={sectionTitleStyle}>桌宠大小</h4>
          <p style={sectionDescStyle}>调整像素桌宠的显示缩放比例</p>
          <div style={{ display: 'flex', gap: 8 }}>
            {SCALES.map((s) => (
              <button
                key={s.value}
                onClick={() => setPetScale(s.value)}
                style={{
                  flex: 1,
                  padding: '12px 0',
                  borderRadius: 12,
                  background: petScale === s.value
                    ? 'linear-gradient(135deg, rgba(107,63,160,0.3), rgba(155,110,199,0.2))'
                    : 'rgba(255,255,255,0.04)',
                  border: petScale === s.value
                    ? '2px solid rgba(155,110,199,0.5)'
                    : '2px solid rgba(255,255,255,0.06)',
                  color: petScale === s.value ? 'white' : 'rgba(255,255,255,0.4)',
                  fontSize: 13,
                  fontWeight: petScale === s.value ? 600 : 400,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  boxShadow: petScale === s.value ? '0 0 16px rgba(107,63,160,0.2)' : 'none',
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Data management */}
        <div style={{
          ...sectionStyle,
          border: '1px solid rgba(239,68,68,0.1)',
          background: 'linear-gradient(135deg, rgba(239,68,68,0.04), rgba(239,68,68,0.01))',
        }}>
          <h4 style={{ ...sectionTitleStyle, color: '#f87171' }}>数据管理</h4>
          <p style={sectionDescStyle}>清除所有本地存储的数据，包括笔记、知识库和设置</p>
          <button
            onClick={handleClear}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 14px',
              borderRadius: 12,
              background: 'rgba(239,68,68,0.08)',
              border: '1px solid rgba(239,68,68,0.15)',
              color: '#f87171',
              fontSize: 12,
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            🗑️ 清除所有数据
          </button>
        </div>

        {/* About */}
        <div style={{ textAlign: 'center', padding: '20px 0 10px' }}>
          <div style={{
            width: 60,
            height: 60,
            margin: '0 auto 14px',
            borderRadius: 16,
            background: 'linear-gradient(135deg, #6b3fa0, #9b6ec7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 8px 24px rgba(107,63,160,0.4)',
            fontSize: 28,
          }}>
            👾
          </div>
          <p style={{ fontSize: 15, fontWeight: 700, color: 'rgba(255,255,255,0.9)', margin: '0 0 4px 0' }}>Paper Reader</p>
          <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.35)', margin: '0 0 10px 0' }}>论文阅读助手 v1.5.0</p>
        </div>
      </div>
    </PanelWrapper>
  );
});
