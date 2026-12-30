export type BookType = 'all' | 'fiction' | 'nonfiction';
export type LengthBucket = 'any' | 'short' | 'medium' | 'long';
export type EraBucket = 'any' | 'classic' | 'modern' | 'recent';
export type AudienceBucket = 'any' | 'adult' | 'young_adult' | 'children';
export type LanguageCode = 'any' | 'eng' | 'spa' | 'fre' | 'ger' | 'jpn' | 'ita' | 'por';

export type GenreId =
  | 'any'
  | 'literary'
  | 'scifi'
  | 'fantasy'
  | 'mystery'
  | 'thriller'
  | 'romance'
  | 'historical'
  | 'horror'
  | 'biography'
  | 'history'
  | 'science'
  | 'philosophy'
  | 'psychology'
  | 'essays'
  | 'travel';

export interface FilterState {
  count: number;
  bookType: BookType;
  length: LengthBucket;
  genre: GenreId;
  era: EraBucket;
  language: LanguageCode;
  audience: AudienceBucket;
}

export interface Book {
  id: string;
  title: string;
  authors: string[];
  firstPublishYear?: number;
  pageCount?: number;
  coverUrl?: string;
  subjects: string[];
  languages: string[];
  firstSentence?: string;
  description?: string;
  openLibraryUrl: string;
  bookType?: 'fiction' | 'nonfiction';
  audience?: 'adult' | 'young_adult' | 'children';
  source: 'openlibrary' | 'fallback' | 'fixture';
}

export interface SkippedEntry {
  id: string;
  title: string;
  author: string;
  skippedAt: number;
}

export interface RelaxationSuggestion {
  label: string;
  patch: Partial<FilterState>;
}

export interface DrawResult {
  books: Book[];
  requestedCount: number;
  source: 'openlibrary' | 'fallback';
  offlineFallback: boolean;
  shortfallReason?: string;
  suggestedRelaxation?: RelaxationSuggestion;
}

export type BreakUiMode = 'live' | 'demo' | 'worst' | 'empty' | 'one' | 'huge';
