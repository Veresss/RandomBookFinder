import { FALLBACK_BOOKS } from './fallbackBooks';
import type { Book, BreakUiMode } from '../types/book';

const LONG_SYNOPSIS =
  'In the autumn of 1894, cartographer Aleksandra Wiśniewska-Kowalczyk arrives at the frostbound archive of Konigsberg with four trunks of brass survey instruments, three disputed parish ledgers, and an unverified letter from a cousin who vanished somewhere between Gdańsk and Vladivostok. Over the course of six winters, the narrative braids together hydrographic surveys, merchant guild diaries, marginalia scribbled in Prussian ink, and overheard tavern debates about whether a boundary drawn on vellum can ever hold back a shifting river delta. '.repeat(
    4,
  );

export const DEMO_BOOKS: Book[] = FALLBACK_BOOKS.slice(0, 3);

// Realistic worst-case catalog mapped to break-ui/CATALOG.md
export const WORST_CASE_BOOKS: Book[] = [
  {
    id: 'worst-1',
    title:
      'The Complete Annotated Compendium of Comparative Cartography, Maritime Treaties, and North Atlantic Lighthouse Architecture in the Nineteenth Century',
    authors: ['Aleksandra Wiśniewska-Kowalczyk', 'Christopher Alexander Montgomery III'],
    firstPublishYear: 1897,
    pageCount: 1488,
    coverUrl: 'https://covers.openlibrary.org/b/id/8231990-L.jpg',
    subjects: [
      'historical fiction',
      'cartography',
      'maritime-history-and-hydrographic-surveying-archive',
      'architecture',
      'treaties',
      'essays',
      'navigation',
      'europe',
      'biography',
      'geography',
      'annotated edition',
      'reference',
      'oceanography',
      'engineering',
      'coastal studies',
    ],
    languages: ['eng', 'pol', 'ger'],
    description: LONG_SYNOPSIS,
    openLibraryUrl: 'https://example.org/works/worst-1',
    source: 'fixture',
  },
  {
    id: 'worst-2',
    title: 'Donaudampfschifffahrtsgesellschaftskapitän',
    authors: ['Konstantin Oberhauser-Wettstein'],
    firstPublishYear: 1924,
    pageCount: 412,
    // Deliberate 404 URL to test cover onError fallback
    coverUrl: 'https://example.test/broken-cover-404.jpg',
    subjects: ['Benachrichtigungseinstellungen', 'Paramètres de confidentialité et de sécurité'],
    languages: ['ger'],
    description: 'Unbreakable 42-character German compound title paired with a broken cover image.',
    openLibraryUrl: 'https://example.org/works/worst-2',
    source: 'fixture',
  },
  {
    id: 'worst-3',
    title: 'Jo',
    authors: ['Đặng Thị Ngọc Hân'],
    // Missing publish year, missing page count, missing cover
    subjects: [],
    languages: ['vie'],
    openLibraryUrl: 'https://example.org/works/worst-3',
    source: 'fixture',
  },
  {
    id: 'worst-4',
    title: 'موسم الهجرة إلى الشمال — Season of Migration',
    authors: ['نور الهدى عبد الرحمن', "Seán O'Brien-Ó Súilleabháin"],
    firstPublishYear: 1966,
    pageCount: 169,
    subjects: ['<b>raw html</b>', '&amp; entities', '**markdown**'],
    languages: ['ara', 'eng'],
    description:
      '<script>alert(1)</script> &amp; **must render literally** without interpreting HTML or Markdown.\nLine two after an explicit newline.',
    openLibraryUrl: 'https://example.org/works/worst-4',
    source: 'fixture',
  },
  {
    id: 'worst-5',
    title: '🦊 三体：死神永生 — 👩🏽‍💻 Collected Editions',
    authors: ['王秀英', 'Ólafur Darri Ólafsson', 'María José de la Cruz y Fernández'],
    firstPublishYear: 2010,
    pageCount: 12400,
    subjects: ['science fiction', 'philosophy', 'cosmology'],
    languages: ['zho', 'eng'],
    description: 'Tests CJK, emoji/ZWJ surrogate pairs, stacked diacritics, and 5-digit page counts.',
    openLibraryUrl: 'https://example.org/works/worst-5',
    source: 'fixture',
  },
  {
    id: 'worst-6',
    title: 'X',
    authors: [],
    firstPublishYear: 2026,
    pageCount: 1,
    subjects: ['a'],
    languages: ['eng'],
    description: 'One-letter title, zero authors, and a 1-page count to test pluralization.',
    openLibraryUrl: 'https://example.org/works/worst-6',
    source: 'fixture',
  },
];

export const ONE_BOOK: Book[] = [
  {
    ...FALLBACK_BOOKS[0],
    pageCount: 1,
    source: 'fixture',
  },
];

export function buildHugeBooks(total = 200): Book[] {
  const result: Book[] = [];
  for (let i = 0; i < total; i += 1) {
    const base = FALLBACK_BOOKS[i % FALLBACK_BOOKS.length];
    result.push({
      ...base,
      id: `huge-${i + 1}`,
      title: `${base.title} (Ed. #${i + 1})`,
      source: 'fixture',
    });
  }
  return result;
}

export function getBreakUiBooks(mode: Exclude<BreakUiMode, 'live'>): Book[] {
  switch (mode) {
    case 'demo':
      return DEMO_BOOKS;
    case 'worst':
      return WORST_CASE_BOOKS;
    case 'empty':
      return [];
    case 'one':
      return ONE_BOOK;
    case 'huge':
      return buildHugeBooks(200);
  }
}
