import { useState, useEffect, memo } from 'react';
import { translate } from '../services/deepseek';
import { useStore } from '../stores/useStore';
import PanelWrapper from './PanelWrapper';

interface Props {
  onClose: () => void;
}

const LANGUAGES = [
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'zh', name: '中文', flag: '🇨🇳' },
  { code: 'ja', name: '日本語', flag: '🇯🇵' },
  { code: 'ko', name: '한국어', flag: '🇰🇷' },
  { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { code: 'fr', name: 'Français', flag: '🇫🇷' },
];

const sectionLabelStyle: React.CSSProperties = {
  fontSize: 10,
  color: 'rgba(255,255,255,0.35)',
  textTransform: 'uppercase',
  letterSpacing: 1.2,
  fontWeight: 600,
};

export default memo(function TranslatePanel({ onClose }: Props) {
  const { capturedContent, apiKey } = useStore();
  const [sourceText, setSourceText] = useState(capturedContent || '');
  const [translatedText, setTranslatedText] = useState('');
  const [sourceLang, setSourceLang] = useState('en');
  const [targetLang, setTargetLang] = useState('zh');
  const [isTranslating, setIsTranslating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (capturedContent && !sourceText) {
      setSourceText(capturedContent);
    }
  }, [capturedContent]);

  const handleTranslate = async () => {
    if (!sourceText.trim()) return;
    if (!apiKey) {
      setError('请先在设置中配置 API Key');
      return;
    }

    setIsTranslating(true);
    setError('');
    setTranslatedText('');

    try {
      const from = LANGUAGES.find(l => l.code === sourceLang)?.name || sourceLang;
      const to = LANGUAGES.find(l => l.code === targetLang)?.name || targetLang;
      const result = await translate(apiKey, sourceText, from, to);
      setTranslatedText(result);
    } catch (err: any) {
      setError(err.message || '翻译失败，请重试');
    } finally {
      setIsTranslating(false);
    }
  };

  const swapLanguages = () => {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setSourceText(translatedText);
    setTranslatedText(sourceText);
  };

  const selectStyle: React.CSSProperties = {
    flex: 1,
    padding: '10px 12px',
    borderRadius: 12,
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.08)',
    color: 'white',
    fontSize: 12,
    cursor: 'pointer',
    transition: 'border-color 0.2s, box-shadow 0.2s',
  };

  return (
    <PanelWrapper onClose={onClose} title="翻译" icon="🌐" color="#8b5cf6">
      <div style={{ padding: 16 }}>
        {/* Language selector */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          marginBottom: 16,
          padding: 10,
          borderRadius: 14,
          background: 'linear-gradient(135deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01))',
          border: '1px solid rgba(255,255,255,0.05)',
        }}>
          <select
            value={sourceLang}
            onChange={(e) => setSourceLang(e.target.value)}
            style={selectStyle}
            onFocus={e => { e.target.style.borderColor = 'rgba(139,92,246,0.4)'; e.target.style.boxShadow = '0 0 0 3px rgba(139,92,246,0.1)'; }}
            onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.08)'; e.target.style.boxShadow = 'none'; }}
          >
            {LANGUAGES.map(lang => (
              <option key={lang.code} value={lang.code} style={{ background: '#1e293b' }}>
                {lang.flag} {lang.name}
              </option>
            ))}
          </select>

          <button
            onClick={swapLanguages}
            style={{
              width: 38,
              height: 38,
              borderRadius: 12,
              background: 'rgba(139,92,246,0.12)',
              border: '1px solid rgba(139,92,246,0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: 'rgba(255,255,255,0.5)',
              fontSize: 18,
              transition: 'all 0.2s',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'rgba(139,92,246,0.2)';
              e.currentTarget.style.color = 'white';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'rgba(139,92,246,0.12)';
              e.currentTarget.style.color = 'rgba(255,255,255,0.5)';
            }}
          >
            ⇄
          </button>

          <select
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value)}
            style={selectStyle}
            onFocus={e => { e.target.style.borderColor = 'rgba(139,92,246,0.4)'; e.target.style.boxShadow = '0 0 0 3px rgba(139,92,246,0.1)'; }}
            onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.08)'; e.target.style.boxShadow = 'none'; }}
          >
            {LANGUAGES.map(lang => (
              <option key={lang.code} value={lang.code} style={{ background: '#1e293b' }}>
                {lang.flag} {lang.name}
              </option>
            ))}
          </select>
        </div>

        {/* Source text */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={sectionLabelStyle}>原文</span>
            {capturedContent && sourceText === capturedContent && (
              <span style={{
                fontSize: 10, color: 'rgba(74,222,128,0.7)', display: 'flex', alignItems: 'center', gap: 5,
                background: 'rgba(74,222,128,0.08)', padding: '3px 10px', borderRadius: 20,
                border: '1px solid rgba(74,222,128,0.12)',
              }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ade80', boxShadow: '0 0 6px rgba(74,222,128,0.4)' }} />
                已自动填入
              </span>
            )}
          </div>
          <textarea
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            placeholder="输入或粘贴要翻译的文本..."
            style={{
              width: '100%',
              height: 130,
              padding: 14,
              borderRadius: 14,
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.06)',
              color: 'rgba(255,255,255,0.8)',
              fontSize: 13,
              resize: 'none',
              lineHeight: 1.7,
              transition: 'border-color 0.2s, box-shadow 0.2s',
            }}
            onFocus={e => { e.target.style.borderColor = 'rgba(139,92,246,0.3)'; e.target.style.boxShadow = '0 0 0 3px rgba(139,92,246,0.08)'; }}
            onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.06)'; e.target.style.boxShadow = 'none'; }}
          />
        </div>

        {/* Translate button */}
        <button
          onClick={handleTranslate}
          disabled={isTranslating || !sourceText.trim()}
          className="gradient-btn"
          style={{
            width: '100%',
            padding: '13px 0',
            background: 'linear-gradient(135deg, #8b5cf6, #a855f7, #ec4899)',
            backgroundSize: '200% 200%',
            animation: isTranslating ? 'gradient-shift 2s ease infinite' : 'none',
            marginBottom: 16,
            fontSize: 13,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          {isTranslating ? (
            <>
              <div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              翻译中...
            </>
          ) : (
            '翻译'
          )}
        </button>

        {/* Error */}
        {error && (
          <div style={{
            padding: '12px 14px',
            borderRadius: 12,
            background: 'rgba(239,68,68,0.08)',
            border: '1px solid rgba(239,68,68,0.15)',
            color: '#f87171',
            fontSize: 12,
            marginBottom: 16,
          }}>
            {error}
          </div>
        )}

        {/* Result */}
        {translatedText && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={sectionLabelStyle}>译文</span>
              <button
                onClick={() => navigator.clipboard.writeText(translatedText)}
                style={{
                  fontSize: 10,
                  color: '#a78bfa',
                  background: 'rgba(139,92,246,0.1)',
                  border: '1px solid rgba(139,92,246,0.15)',
                  borderRadius: 8,
                  cursor: 'pointer',
                  padding: '4px 10px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                📋 复制
              </button>
            </div>
            <div style={{
              padding: 14,
              borderRadius: 14,
              background: 'linear-gradient(135deg, rgba(139,92,246,0.08), rgba(139,92,246,0.03))',
              border: '1px solid rgba(139,92,246,0.12)',
              color: 'rgba(255,255,255,0.8)',
              fontSize: 13,
              minHeight: 80,
              lineHeight: 1.7,
            }}>
              {translatedText}
            </div>
          </div>
        )}
      </div>
    </PanelWrapper>
  );
});
