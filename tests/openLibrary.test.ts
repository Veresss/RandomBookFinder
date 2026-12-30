import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_FILTERS } from '../src/data/filters.ts';
import {
  buildSearchQuery,
  drawBooks,
  drawFromFallback,
  matchesLength,
  suggestRelaxation,
} from '../src/services/openLibrary.ts';
import type { FilterState } from '../src/types/book.ts';

test('buildSearchQuery encodes all 6 filters cleanly', () => {
  const filters: FilterState = {
    count: 5,
    bookType: 'fiction',
    length: 'short',
    genre: 'scifi',
    era: 'classic',
    language: 'fre',
    audience: 'young_adult',
  };
  const q = buildSearchQuery(filters);
  assert.match(q, /subject:"science fiction"/);
  assert.match(q, /subject:fiction/);
  assert.match(q, /number_of_pages_median:\[1 TO 199\]/);
  assert.match(q, /first_publish_year:\[\* TO 1969\]/);
  assert.match(q, /language:fre/);
  assert.match(q, /subject:"young adult"/);
});

test('matchesLength strictly rejects missing page counts when a length bucket is active', () => {
  assert.equal(matchesLength(undefined, 'any'), true);
  assert.equal(matchesLength(undefined, 'short'), false);
  assert.equal(matchesLength(0, 'short'), false);
  assert.equal(matchesLength(199, 'short'), true);
  assert.equal(matchesLength(200, 'short'), false);
  assert.equal(matchesLength(200, 'medium'), true);
  assert.equal(matchesLength(400, 'medium'), true);
  assert.equal(matchesLength(401, 'long'), true);
});

test('drawBooks filters Open Library docs strictly and reports shortfalls honestly', async () => {
  const mockFetch = (async () =>
    ({
      ok: true,
      json: async () => ({
        numFound: 3,
        docs: [
          {
            key: '/works/OL1W',
            title: 'Short Match',
            author_name: ['Author A'],
            first_publish_year: 2020,
            number_of_pages_median: 140,
            cover_i: 123,
            subject: ['fiction'],
            language: ['eng'],
          },
          {
            key: '/works/OL2W',
            title: 'Missing Pages Should Be Excluded',
            author_name: ['Author B'],
            first_publish_year: 2020,
            subject: ['fiction'],
          },
          {
            key: '/works/OL3W',
            title: 'Skipped Book',
            author_name: ['Author C'],
            first_publish_year: 2021,
            number_of_pages_median: 120,
            subject: ['fiction'],
          },
        ],
      }),
    }) as Response) as typeof fetch;

  const filters: FilterState = {
    ...DEFAULT_FILTERS,
    count: 3,
    length: 'short',
    era: 'recent',
  };

  const result = await drawBooks(filters, new Set(['/works/OL3W']), {
    fetchImpl: mockFetch,
    randomFn: () => 0,
  });

  assert.equal(result.source, 'openlibrary');
  assert.equal(result.offlineFallback, false);
  assert.equal(result.books.length, 1);
  assert.equal(result.books[0].id, '/works/OL1W');
  assert.ok(result.shortfallReason);
  assert.deepEqual(result.suggestedRelaxation?.patch, { era: 'any' });
});

test('drawBooks falls back to curated local catalog when Open Library is unreachable', async () => {
  const failingFetch = (async () => {
    throw new Error('network down');
  }) as typeof fetch;

  const filters: FilterState = {
    ...DEFAULT_FILTERS,
    count: 3,
    bookType: 'nonfiction',
    length: 'short',
  };

  const result = await drawBooks(filters, new Set(), {
    fetchImpl: failingFetch,
    randomFn: () => 0.1,
  });

  assert.equal(result.source, 'fallback');
  assert.equal(result.offlineFallback, true);
  assert.ok(result.books.length > 0);
  for (const book of result.books) {
    assert.equal(book.bookType, 'nonfiction');
    assert.ok(book.pageCount !== undefined && book.pageCount < 200);
  }
});

test('drawFromFallback excludes skipped IDs and suggestRelaxation prioritizes narrowest filter', () => {
  const first = drawFromFallback({ ...DEFAULT_FILTERS, count: 1 }, new Set(), () => 0);
  assert.equal(first.books.length, 1);
  const excludedId = first.books[0].id;
  const second = drawFromFallback(
    { ...DEFAULT_FILTERS, count: 10 },
    new Set([excludedId]),
    () => 0,
  );
  assert.ok(second.books.every((b) => b.id !== excludedId));

  const suggestion = suggestRelaxation({
    ...DEFAULT_FILTERS,
    language: 'jpn',
    era: 'recent',
    length: 'long',
  });
  assert.deepEqual(suggestion?.patch, { language: 'any' });
});
