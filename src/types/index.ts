export interface Paper {
  id: string;
  title: string;
  authors: string[];
  abstract: string;
  year: number;
  journal?: string;
  doi?: string;
  arxivId?: string;
  tags: string[];
  fileData?: ArrayBuffer;
  fileName?: string;
  fileSize?: number;
  readingProgress: number;
  createdAt: number;
  updatedAt: number;
}

export interface Concept {
  id: string;
  name: string;
  definition: string;
  category: string;
  relatedPaperIds: string[];
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  paperId?: string;
  paperTitle?: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export interface SearchResult {
  id: string;
  title: string;
  authors: string[];
  year: number;
  abstract: string;
  venue: string;
  citationCount: number;
  url: string;
  source: 'semantic_scholar' | 'arxiv' | 'crossref' | 'openalex';
  bookmarked?: boolean;
}


