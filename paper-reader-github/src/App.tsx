import { useState, useEffect, lazy, Suspense, useCallback } from 'react';
import { useStore } from './stores/useStore';
import FloatingWidget from './components/FloatingWidget';

const SearchPanel = lazy(() => import('./components/SearchPanel'));
const TranslatePanel = lazy(() => import('./components/TranslatePanel'));
const KnowledgePanel = lazy(() => import('./components/KnowledgePanel'));
const NotesPanel = lazy(() => import('./components/NotesPanel'));
const SettingsPanel = lazy(() => import('./components/SettingsPanel'));

const LoadingSpinner = () => (
  <div style={{
    width: '100%',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(180deg, rgba(18,25,48,0.98), rgba(15,23,42,0.98))',
    gap: 14,
  }}>
    <div style={{
      width: 36,
      height: 36,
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
    <div style={{
      width: 28,
      height: 28,
      border: '2px solid rgba(255,255,255,0.08)',
      borderTopColor: '#6366f1',
      borderRadius: '50%',
      animation: 'spin 0.8s linear infinite',
    }} />
  </div>
);

declare global {
  interface Window {
    __PANEL_ONLY__?: boolean;
    __INITIAL_PANEL__?: string;
  }
}

export default function App() {
  const panelOnly = window.__PANEL_ONLY__ === true;
  const [activePanel, setActivePanel] = useState<string | null>(
    () => (panelOnly ? window.__INITIAL_PANEL__ || null : null)
  );
  const { initDB, startCapture, stopCapture } = useStore();

  useEffect(() => {
    initDB();
    startCapture();
    return () => stopCapture();
  }, []);

  const handleSelectPanel = useCallback((panel: string) => {
    setActivePanel(panel);
  }, []);

  const handleClosePanel = useCallback(() => {
    // Go back to menu instead of collapsing to pet
    setActivePanel(null);
  }, []);

  if (activePanel) {
    return (
      <div style={{
        width: '100%',
        height: '100%',
        background: 'rgba(15,23,42,0.98)',
        borderRadius: panelOnly ? 0 : 16,
        overflow: 'hidden',
      }}>
        <Suspense fallback={<LoadingSpinner />}>
          {activePanel === 'search' && <SearchPanel onClose={handleClosePanel} />}
          {activePanel === 'translate' && <TranslatePanel onClose={handleClosePanel} />}
          {activePanel === 'knowledge' && <KnowledgePanel onClose={handleClosePanel} />}
          {activePanel === 'notes' && <NotesPanel onClose={handleClosePanel} />}
          {activePanel === 'settings' && <SettingsPanel onClose={handleClosePanel} />}
        </Suspense>
      </div>
    );
  }

  if (panelOnly) return <LoadingSpinner />;

  return <FloatingWidget onSelectPanel={handleSelectPanel} />;
}
