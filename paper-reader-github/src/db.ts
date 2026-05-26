import Dexie from 'dexie';
import type { Paper, Concept, Note } from './types';

class PaperReaderDB extends Dexie {
  papers!: Dexie.Table<Paper, string>;
  concepts!: Dexie.Table<Concept, string>;
  notes!: Dexie.Table<Note, string>;

  constructor() {
    super('PaperReaderDB');
    this.version(1).stores({
      papers: 'id, title, year, createdAt, updatedAt',
      concepts: 'id, name, category, createdAt, updatedAt',
      notes: 'id, title, paperId, createdAt, updatedAt',
    });
  }
}

const db = new PaperReaderDB();
export default db;
