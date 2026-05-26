import { create } from 'zustand';
import db from '../db';
import type { Paper, Concept, Note } from '../types';

interface State {
  papers: Paper[];
  concepts: Concept[];
  notes: Note[];
  apiKey: string;
  petScale: number;
  capturedContent: string | null;
  initDB: () => Promise<void>;
  addPaper: (p: Paper) => Promise<void>;
  removePaper: (id: string) => Promise<void>;
  addConcept: (c: Concept) => Promise<void>;
  removeConcept: (id: string) => Promise<void>;
  updateConcept: (id: string, u: Partial<Concept>) => Promise<void>;
  addNote: (n: Note) => Promise<void>;
  removeNote: (id: string) => Promise<void>;
  updateNote: (id: string, u: Partial<Note>) => Promise<void>;
  setApiKey: (k: string) => void;
  setPetScale: (s: number) => void;
  startCapture: () => void;
  stopCapture: () => void;
}

export const useStore = create<State>((set, get) => ({
  papers: [],
  concepts: [],
  notes: [],
  apiKey: localStorage.getItem('deepseek_api_key') || '',
  petScale: Number(localStorage.getItem('pet_scale')) || 1,
  capturedContent: null,

  initDB: async () => {
    const [papers, concepts, notes] = await Promise.all([
      db.papers.orderBy('createdAt').reverse().toArray(),
      db.concepts.orderBy('createdAt').reverse().toArray(),
      db.notes.orderBy('updatedAt').reverse().toArray(),
    ]);
    set({
      papers, concepts, notes,
      apiKey: localStorage.getItem('deepseek_api_key') || '',
      petScale: Number(localStorage.getItem('pet_scale')) || 1,
    });
  },

  addPaper: async (p) => { await db.papers.add(p); set(s => ({ papers: [p, ...s.papers] })); },
  removePaper: async (id) => { await db.papers.delete(id); set(s => ({ papers: s.papers.filter(p => p.id !== id) })); },

  addConcept: async (c) => { await db.concepts.add(c); set(s => ({ concepts: [c, ...s.concepts] })); },
  removeConcept: async (id) => { await db.concepts.delete(id); set(s => ({ concepts: s.concepts.filter(c => c.id !== id) })); },
  updateConcept: async (id, u) => {
    const updatedAt = Date.now();
    await db.concepts.update(id, { ...u, updatedAt });
    set(s => ({ concepts: s.concepts.map(c => c.id === id ? { ...c, ...u, updatedAt } : c) }));
  },

  addNote: async (n) => { await db.notes.add(n); set(s => ({ notes: [n, ...s.notes] })); },
  removeNote: async (id) => { await db.notes.delete(id); set(s => ({ notes: s.notes.filter(n => n.id !== id) })); },
  updateNote: async (id, u) => {
    const updatedAt = Date.now();
    await db.notes.update(id, { ...u, updatedAt });
    set(s => ({ notes: s.notes.map(n => n.id === id ? { ...n, ...u, updatedAt } : n) }));
  },

  setApiKey: (k) => { localStorage.setItem('deepseek_api_key', k); set({ apiKey: k }); },
  setPetScale: (s) => { localStorage.setItem('pet_scale', String(s)); set({ petScale: s }); },

  startCapture: () => {
    window.electronAPI?.onCaptureContent((content: string) => set({ capturedContent: content }));
  },
  stopCapture: () => {
    window.electronAPI?.removeCaptureListener();
  },
}));
