import { FALLBACK_BOOKS } from '../data/fallbackBooks';
import {
  AUDIENCE_OPTIONS,
  ERA_OPTIONS,
  GENRE_OPTIONS,
  LANGUAGE_OPTIONS,
  LENGTH_OPTIONS,
} from '../data/filters';
import type {
  AudienceBucket,
  Book,
  DrawResult,
  EraBucket,
  FilterState,
  LengthBucket,
  RelaxationSuggestion,
} from '../types/book';

const SEARCH_ENDPOINT = 'https://openlibrary.org/search.json';
const SEARCH_FIELDS = [
  'key',
  'title',
  'author_name',
  'first_publish_year',
  'number_of_pages_median',
  'cover_i',
  'subject',
  'language',
  'first_sentence',
].join(',');

interface OpenLibraryDoc {
  key?: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  number_of_pages_median?: number;
  cover_i?: number;
  subject?: string[];
  language?: string[];
  first_sentence?: string[] | string;
}

interface OpenLibrarySearchResponse {
  numFound?: number;
  docs?: OpenLibraryDoc[];
}

const descriptionCache = new Map<string, string | null>();

export function buildSearchQuery(filters: FilterState): string {
  const clauses: string[] = [];

  if (filters.genre !== 'any') {
    const genre = GENRE_OPTIONS.find((g) => g.value === filters.genre);
    if (genre) {
      clauses.push(`subject:"${genre.querySubject}"`);
    }
  } else if (filters.bookType === 'fiction') {
    clauses.push('subject:fiction');
  } else if (filters.bookType === 'nonfiction') {
    clauses.push('subject:nonfiction');
  }

  if (filters.bookType === 'fiction' && filters.genre !== 'any') {
    clauses.push('subject:fiction');
  } else if (filters.bookType === 'nonfiction' && filters.genre !== 'any') {
    clauses.push('subject:nonfiction');
  }

  if (filters.length === 'short') {
    clauses.push('number_of_pages_median:[1 TO 199]');
  } else if (filters.length === 'medium') {
    clauses.push('number_of_pages_median:[200 TO 400]');
  } else if (filters.length === 'long') {
    clauses.push('number_of_pages_median:[401 TO *]');
  }

  if (filters.era === 'classic') {
    clauses.push('first_publish_year:[* TO 1969]');
  } else if (filters.era === 'modern') {
    clauses.push('first_publish_year:[1970 TO 2009]');
  } else if (filters.era === 'recent') {
    clauses.push('first_publish_year:[2010 TO 2026]');
  }

  if (filters.language !== 'any') {
    clauses.push(`language:${filters.language}`);
  }

  if (filters.audience === 'young_adult') {
    clauses.push('subject:"young adult"');
  } else if (filters.audience === 'children') {
    clauses.push('subject:juvenile');
  }

  if (clauses.length === 0) {
    // Broad default that still yields well-cataloged books with covers and editions
    clauses.push('subject:fiction OR subject:nonfiction');
  }

  return clauses.join(' AND ');
}

export function matchesLength(pageCount: number | undefined, length: LengthBucket): boolean {
  if (length === 'any') return true;
  if (typeof pageCount !== 'number' || !Number.isFinite(pageCount) || pageCount <= 0) {
    return false;
  }
  const bucket = LENGTH_OPTIONS.find((item) => item.value === length);
  if (!bucket) return true;
  if (bucket.min !== undefined && pageCount < bucket.min) return false;
  if (bucket.max !== undefined && pageCount > bucket.max) return false;
  return true;
}

export function matchesEra(year: number | undefined, era: EraBucket): boolean {
  if (era === 'any') return true;
  if (typeof year !== 'number' || !Number.isFinite(year)) return false;
  const bucket = ERA_OPTIONS.find((item) => item.value === era);
  if (!bucket) return true;
  if (bucket.minYear !== undefined && year < bucket.minYear) return false;
  if (bucket.maxYear !== undefined && year > bucket.maxYear) return false;
  return true;
}

function isJuvenileSubjects(subjects: string[]): boolean {
  return subjects.some((s) => {
    const lower = s.toLowerCase();
    return (
      lower.includes('juvenile') ||
      lower.includes('children') ||
      lower.includes('picture book')
    );
  });
}

export function matchesAudience(book: Book, audience: AudienceBucket): boolean {
  if (audience === 'any') return true;
  if (book.audience) {
    return book.audience === audience;
  }
  const juvenile = isJuvenileSubjects(book.subjects);
  const ya = book.subjects.some((s) => s.toLowerCase().includes('young adult'));
  if (audience === 'children') return juvenile;
  if (audience === 'young_adult') return ya;
  // Adult excludes clearly children's titles
  return !juvenile;
}

export function suggestRelaxation(filters: FilterState): RelaxationSuggestion | undefined {
  if (filters.language !== 'any') {
    const lang = LANGUAGE_OPTIONS.find((l) => l.value === filters.language)?.label ?? 'language';
    return { label: `Remove ${lang} filter`, patch: { language: 'any' } };
  }
  if (filters.audience !== 'any') {
    const aud = AUDIENCE_OPTIONS.find((a) => a.value === filters.audience)?.label ?? 'audience';
    return { label: `Remove ${aud} filter`, patch: { audience: 'any' } };
  }
  if (filters.era !== 'any') {
    const era = ERA_OPTIONS.find((e) => e.value === filters.era)?.label ?? 'era';
    return { label: `Remove ${era} era`, patch: { era: 'any' } };
  }
  if (filters.genre !== 'any') {
    const genre = GENRE_OPTIONS.find((g) => g.value === filters.genre)?.label ?? 'genre';
    return { label: `Clear ${genre} genre`, patch: { genre: 'any' } };
  }
  if (filters.length !== 'any') {
    const len = LENGTH_OPTIONS.find((l) => l.value === filters.length)?.label ?? 'length';
    return { label: `Allow any length (was ${len})`, patch: { length: 'any' } };
  }
  if (filters.bookType !== 'all') {
    return { label: 'Show both fiction and non-fiction', patch: { bookType: 'all' } };
  }
  return undefined;
}

export function shuffle<T>(items: T[], randomFn: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(randomFn() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function docToBook(doc: OpenLibraryDoc): Book | null {
  if (!doc.key || !doc.title) return null;
  const firstSentence = Array.isArray(doc.first_sentence)
    ? doc.first_sentence[0]
    : doc.first_sentence;
  const pageCount =
    typeof doc.number_of_pages_median === 'number' && doc.number_of_pages_median > 0
      ? Math.round(doc.number_of_pages_median)
      : undefined;

  return {
    id: doc.key,
    title: doc.title.trim(),
    authors: Array.isArray(doc.author_name) ? doc.author_name.filter(Boolean) : [],
    firstPublishYear:
      typeof doc.first_publish_year === 'number' ? doc.first_publish_year : undefined,
    pageCount,
    coverUrl:
      typeof doc.cover_i === 'number' && doc.cover_i > 0
        ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`
        : undefined,
    subjects: Array.isArray(doc.subject) ? doc.subject.slice(0, 8) : [],
    languages: Array.isArray(doc.language) ? doc.language : [],
    firstSentence,
    openLibraryUrl: `https://openlibrary.org${doc.key}`,
    source: 'openlibrary',
  };
}

function buildShortfallMeta(
  matchedCount: number,
  requestedCount: number,
  filters: FilterState,
): Pick<DrawResult, 'shortfallReason' | 'suggestedRelaxation'> {
  if (matchedCount >= requestedCount) return {};
  const noun = requestedCount === 1 ? 'book' : 'books';
  const shortfallReason =
    matchedCount === 0
      ? 'No books matched every active filter.'
      : `Found ${matchedCount} of ${requestedCount} ${noun} matching every filter.`;
  return {
    shortfallReason,
    suggestedRelaxation: suggestRelaxation(filters),
  };
}

export function drawFromFallback(
  filters: FilterState,
  excludeIds: ReadonlySet<string>,
  randomFn: () => number = Math.random,
): DrawResult {
  const genreQuery =
    filters.genre !== 'any'
      ? GENRE_OPTIONS.find((g) => g.value === filters.genre)?.querySubject.toLowerCase()
      : undefined;

  const eligible = FALLBACK_BOOKS.filter((book) => {
    if (excludeIds.has(book.id)) return false;
    if (filters.bookType !== 'all' && book.bookType !== filters.bookType) return false;
    if (genreQuery && !book.subjects.some((s) => s.toLowerCase().includes(genreQuery))) {
      return false;
    }
    if (!matchesLength(book.pageCount, filters.length)) return false;
    if (!matchesEra(book.firstPublishYear, filters.era)) return false;
    if (filters.language !== 'any' && !book.languages.includes(filters.language)) return false;
    if (!matchesAudience(book, filters.audience)) return false;
    return true;
  });

  const picked = shuffle(eligible, randomFn).slice(0, filters.count);
  return {
    books: picked,
    requestedCount: filters.count,
    source: 'fallback',
    offlineFallback: true,
    ...buildShortfallMeta(picked.length, filters.count, filters),
  };
}

export interface DrawOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  randomFn?: () => number;
}

export async function drawBooks(
  filters: FilterState,
  excludeIds: ReadonlySet<string>,
  options: DrawOptions = {},
): Promise<DrawResult> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 9000;
  const randomFn = options.randomFn ?? Math.random;

  const query = buildSearchQuery(filters);
  // Randomize a modest offset on broader queries while staying within page 1 on narrow ones
  const activeCount =
    (filters.bookType !== 'all' ? 1 : 0) +
    (filters.length !== 'any' ? 1 : 0) +
    (filters.genre !== 'any' ? 1 : 0) +
    (filters.era !== 'any' ? 1 : 0) +
    (filters.language !== 'any' ? 1 : 0) +
    (filters.audience !== 'any' ? 1 : 0);

  const maxPage = activeCount <= 1 ? 8 : activeCount === 2 ? 4 : 1;
  const page = Math.floor(randomFn() * maxPage) + 1;

  const buildUrl = (pageNum: number) => {
    const params = new URLSearchParams({
      q: query,
      fields: SEARCH_FIELDS,
      limit: '60',
      page: String(pageNum),
    });
    return `${SEARCH_ENDPOINT}?${params.toString()}`;
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let response = await fetchImpl(buildUrl(page), {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`Open Library HTTP ${response.status}`);
    }
    let payload = (await response.json()) as OpenLibrarySearchResponse;
    let docs = Array.isArray(payload.docs) ? payload.docs : [];

    // If our random page overshot available results, retry page 1 cleanly
    if (docs.length === 0 && page > 1) {
      response = await fetchImpl(buildUrl(1), {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      if (response.ok) {
        payload = (await response.json()) as OpenLibrarySearchResponse;
        docs = Array.isArray(payload.docs) ? payload.docs : [];
      }
    }

    const seenKeys = new Set<string>();
    const candidates: Book[] = [];

    for (const doc of docs) {
      const book = docToBook(doc);
      if (!book) continue;
      if (excludeIds.has(book.id) || seenKeys.has(book.id)) continue;
      if (!matchesLength(book.pageCount, filters.length)) continue;
      if (!matchesEra(book.firstPublishYear, filters.era)) continue;
      if (!matchesAudience(book, filters.audience)) continue;
      seenKeys.add(book.id);
      candidates.push(book);
    }

    // Prefer editions with covers when plenty of matches exist, without starving sparse queries
    const withCovers = candidates.filter((b) => Boolean(b.coverUrl));
    const pool =
      withCovers.length >= filters.count * 2
        ? shuffle(withCovers, randomFn)
        : shuffle(candidates, randomFn);

    const picked = pool.slice(0, filters.count);

    return {
      books: picked,
      requestedCount: filters.count,
      source: 'openlibrary',
      offlineFallback: false,
      ...buildShortfallMeta(picked.length, filters.count, filters),
    };
  } catch {
    return drawFromFallback(filters, excludeIds, randomFn);
  } finally {
    clearTimeout(timer);
  }
}

function cleanDescription(raw: unknown): string | null {
  let text = '';
  if (typeof raw === 'string') {
    text = raw;
  } else if (raw && typeof raw === 'object' && 'value' in raw) {
    const val = (raw as { value?: unknown }).value;
    if (typeof val === 'string') text = val;
  }
  if (!text) return null;
  // Strip Open Library markdown reference links like [1]: http://... and [label][1]
  const cleaned = text
    .replace(/\r\n/g, '\n')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\[\d+\]/g, '$1')
    .replace(/^\[\d+\]:.*$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return cleaned || null;
}

export async function fetchBookDescription(
  workId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string | null> {
  if (!workId.startsWith('/works/')) return null;
  if (descriptionCache.has(workId)) {
    return descriptionCache.get(workId) ?? null;
  }
  try {
    const res = await fetchImpl(`https://openlibrary.org${workId}.json`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { description?: unknown };
    const text = cleanDescription(data.description);
    descriptionCache.set(workId, text);
    return text;
  } catch {
    return null;
  }
}
