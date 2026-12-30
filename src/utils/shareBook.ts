import { Platform, Share } from 'react-native';
import type { Book } from '../types/book';

export type ShareOutcome = 'shared' | 'copied' | 'dismissed';

function formatBookLine(book: Book): string {
  const author = book.authors.length > 0 ? ` by ${book.authors[0]}` : '';
  const year = book.firstPublishYear ? ` (${book.firstPublishYear})` : '';
  return `${book.title}${author}${year} — ${book.openLibraryUrl}`;
}

export async function shareBooks(books: Book[]): Promise<ShareOutcome> {
  if (books.length === 0) return 'dismissed';
  const title = books.length === 1 ? books[0].title : `Folio draw (${books.length} books)`;
  const message =
    books.length === 1
      ? formatBookLine(books[0])
      : `My Folio book draw:\n\n${books.map((b, idx) => `${idx + 1}. ${formatBookLine(b)}`).join('\n')}`;

  if (Platform.OS === 'web') {
    const nav = typeof navigator !== 'undefined' ? navigator : undefined;
    if (nav && typeof nav.share === 'function') {
      try {
        await nav.share({ title, text: message });
        return 'shared';
      } catch {
        // User cancelled or web share blocked; fall through to clipboard
      }
    }
    if (nav?.clipboard && typeof nav.clipboard.writeText === 'function') {
      try {
        await nav.clipboard.writeText(message);
        return 'copied';
      } catch {
        return 'dismissed';
      }
    }
    return 'dismissed';
  }

  try {
    const result = await Share.share({ title, message });
    return result.action === Share.sharedAction ? 'shared' : 'dismissed';
  } catch {
    return 'dismissed';
  }
}
