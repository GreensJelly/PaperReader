interface ApiFetchResult {
  ok: boolean;
  status: number;
  text: string;
}

interface ElectronAPI {
  expand: () => void;
  collapse: () => void;
  move: (dx: number, dy: number) => void;
  hide: () => void;
  startCapture: () => void;
  stopCapture: () => void;
  getClipboard: () => Promise<string>;
  isExpanded: () => Promise<boolean>;
  apiFetch: (url: string, options?: { method?: string; accept?: string; headers?: Record<string, string> }) => Promise<ApiFetchResult>;
  onCaptureContent: (callback: (content: string) => void) => void;
  removeCaptureListener: () => void;
  onExpand: (callback: () => void) => void;
  onCollapse: (callback: () => void) => void;
  removeExpandListener: () => void;
  removeCollapseListener: () => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

export {};
