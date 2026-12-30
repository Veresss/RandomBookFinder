import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Book, SkippedEntry } from '../types/book';

const SAVED_KEY = 'folio.savedBooks.v1';
const SKIPPED_KEY = 'folio.skippedBooks.v1';

export function useLibrary() {
  const [savedBooks, setSavedBooks] = useState<Book[]>([]);
  const [skippedBooks, setSkippedBooks] = useState<SkippedEntry[]>([]);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([AsyncStorage.getItem(SAVED_KEY), AsyncStorage.getItem(SKIPPED_KEY)])
      .then(([savedRaw, skippedRaw]) => {
        if (!active) return;
        if (savedRaw) {
          const parsed = JSON.parse(savedRaw) as Book[];
          if (Array.isArray(parsed)) setSavedBooks(parsed);
        }
        if (skippedRaw) {
          const parsed = JSON.parse(skippedRaw) as SkippedEntry[];
          if (Array.isArray(parsed)) setSkippedBooks(parsed);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const savedIds = useMemo(() => new Set(savedBooks.map((b) => b.id)), [savedBooks]);
  const skippedIds = useMemo(() => new Set(skippedBooks.map((s) => s.id)), [skippedBooks]);

  const toggleSave = useCallback((book: Book): boolean => {
    let savedNow = false;
    setSavedBooks((prev) => {
      const exists = prev.some((item) => item.id === book.id);
      const next = exists ? prev.filter((item) => item.id !== book.id) : [book, ...prev];
      savedNow = !exists;
      AsyncStorage.setItem(SAVED_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
    return savedNow;
  }, []);

  const skipBook = useCallback((book: Book) => {
    setSkippedBooks((prev) => {
      if (prev.some((item) => item.id === book.id)) return prev;
      const entry: SkippedEntry = {
        id: book.id,
        title: book.title,
        author: book.authors[0] ?? 'Unknown author',
        skippedAt: Date.now(),
      };
      const next = [entry, ...prev];
      AsyncStorage.setItem(SKIPPED_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const unskipBook = useCallback((id: string) => {
    setSkippedBooks((prev) => {
      const next = prev.filter((item) => item.id !== id);
      AsyncStorage.setItem(SKIPPED_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const clearSkipped = useCallback(() => {
    setSkippedBooks([]);
    AsyncStorage.setItem(SKIPPED_KEY, '[]').catch(() => {});
  }, []);

  return {
    savedBooks,
    savedIds,
    skippedBooks,
    skippedIds,
    isReady,
    toggleSave,
    skipBook,
    unskipBook,
    clearSkipped,
  };
}
