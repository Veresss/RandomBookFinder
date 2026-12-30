import type {
  AudienceBucket,
  BookType,
  EraBucket,
  FilterState,
  GenreId,
  LanguageCode,
  LengthBucket,
} from '../types/book';

export const MIN_DRAW_COUNT = 1;
export const MAX_DRAW_COUNT = 10;

export const DEFAULT_FILTERS: FilterState = {
  count: 3,
  bookType: 'all',
  length: 'any',
  genre: 'any',
  era: 'any',
  language: 'any',
  audience: 'any',
};

export const BOOK_TYPE_OPTIONS: Array<{ value: BookType; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'fiction', label: 'Fiction' },
  { value: 'nonfiction', label: 'Non-fiction' },
];

export const LENGTH_OPTIONS: Array<{
  value: LengthBucket;
  label: string;
  detail: string;
  min?: number;
  max?: number;
}> = [
  { value: 'any', label: 'Any length', detail: 'All page counts' },
  { value: 'short', label: 'Short', detail: 'Under 200 p.', min: 1, max: 199 },
  { value: 'medium', label: 'Medium', detail: '200–400 p.', min: 200, max: 400 },
  { value: 'long', label: 'Long', detail: '400+ p.', min: 401 },
];

export interface GenreOption {
  value: GenreId;
  label: string;
  querySubject: string;
  group: 'fiction' | 'nonfiction';
}

export const GENRE_OPTIONS: GenreOption[] = [
  { value: 'literary', label: 'Literary', querySubject: 'literary fiction', group: 'fiction' },
  { value: 'scifi', label: 'Sci-Fi', querySubject: 'science fiction', group: 'fiction' },
  { value: 'fantasy', label: 'Fantasy', querySubject: 'fantasy', group: 'fiction' },
  { value: 'mystery', label: 'Mystery', querySubject: 'mystery', group: 'fiction' },
  { value: 'thriller', label: 'Thriller', querySubject: 'thriller', group: 'fiction' },
  { value: 'romance', label: 'Romance', querySubject: 'romance', group: 'fiction' },
  { value: 'historical', label: 'Historical', querySubject: 'historical fiction', group: 'fiction' },
  { value: 'horror', label: 'Horror', querySubject: 'horror', group: 'fiction' },
  { value: 'biography', label: 'Biography', querySubject: 'biography', group: 'nonfiction' },
  { value: 'history', label: 'History', querySubject: 'history', group: 'nonfiction' },
  { value: 'science', label: 'Science', querySubject: 'science', group: 'nonfiction' },
  { value: 'philosophy', label: 'Philosophy', querySubject: 'philosophy', group: 'nonfiction' },
  { value: 'psychology', label: 'Psychology', querySubject: 'psychology', group: 'nonfiction' },
  { value: 'essays', label: 'Essays', querySubject: 'essays', group: 'nonfiction' },
  { value: 'travel', label: 'Travel', querySubject: 'travel', group: 'nonfiction' },
];

export const ERA_OPTIONS: Array<{
  value: EraBucket;
  label: string;
  detail: string;
  minYear?: number;
  maxYear?: number;
}> = [
  { value: 'any', label: 'Any era', detail: 'All years' },
  { value: 'classic', label: 'Classic', detail: 'Before 1970', maxYear: 1969 },
  { value: 'modern', label: 'Modern', detail: '1970–2009', minYear: 1970, maxYear: 2009 },
  { value: 'recent', label: 'Recent', detail: '2010–present', minYear: 2010 },
];

export const LANGUAGE_OPTIONS: Array<{ value: LanguageCode; label: string }> = [
  { value: 'any', label: 'Any language' },
  { value: 'eng', label: 'English' },
  { value: 'spa', label: 'Spanish' },
  { value: 'fre', label: 'French' },
  { value: 'ger', label: 'German' },
  { value: 'jpn', label: 'Japanese' },
  { value: 'ita', label: 'Italian' },
  { value: 'por', label: 'Portuguese' },
];

export const AUDIENCE_OPTIONS: Array<{ value: AudienceBucket; label: string }> = [
  { value: 'any', label: 'Any audience' },
  { value: 'adult', label: 'Adult' },
  { value: 'young_adult', label: 'Young adult' },
  { value: 'children', label: 'Children' },
];

// Deterministic bookbinding cloth palette for book spines & typographic covers
export const SPINE_PALETTE = [
  '#1E4D3B', // library buckram green
  '#243B5A', // oxford navy cloth
  '#8F2D36', // oxblood linen
  '#5E4352', // plum cloth
  '#6E542B', // ochre calfskin
  '#2B4F54', // slate teal
] as const;

export function getSpineColor(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  return SPINE_PALETTE[Math.abs(hash) % SPINE_PALETTE.length];
}

export function getActiveAdvancedChips(
  filters: FilterState,
): Array<{ key: 'genre' | 'era' | 'language' | 'audience'; label: string }> {
  const chips: Array<{ key: 'genre' | 'era' | 'language' | 'audience'; label: string }> = [];
  if (filters.genre !== 'any') {
    const genre = GENRE_OPTIONS.find((g) => g.value === filters.genre);
    if (genre) chips.push({ key: 'genre', label: genre.label });
  }
  if (filters.era !== 'any') {
    const era = ERA_OPTIONS.find((e) => e.value === filters.era);
    if (era) chips.push({ key: 'era', label: era.label });
  }
  if (filters.language !== 'any') {
    const lang = LANGUAGE_OPTIONS.find((l) => l.value === filters.language);
    if (lang) chips.push({ key: 'language', label: lang.label });
  }
  if (filters.audience !== 'any') {
    const aud = AUDIENCE_OPTIONS.find((a) => a.value === filters.audience);
    if (aud) chips.push({ key: 'audience', label: aud.label });
  }
  return chips;
}

export function formatCountLabel(count: number, singular: string, plural: string): string {
  const formatted = new Intl.NumberFormat().format(count);
  return `${formatted} ${count === 1 ? singular : plural}`;
}
