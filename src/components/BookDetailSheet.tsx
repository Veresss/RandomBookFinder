import { Feather } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { formatCountLabel } from '../data/filters';
import type { ThemePalette } from '../hooks/useTheme';
import { fetchBookDescription } from '../services/openLibrary';
import type { Book } from '../types/book';
import { BookCover } from './BookCover';
import { DraggableSheet } from './DraggableSheet';
import { PressableScale } from './PressableScale';

interface BookDetailSheetProps {
  book: Book | null;
  palette: ThemePalette;
  serifFont?: string;
  isSaved: boolean;
  onClose: () => void;
  onToggleSave: (book: Book) => void;
  onSkip: (book: Book) => void;
  onShare: (book: Book) => void;
}

export function BookDetailSheet({
  book,
  palette,
  serifFont,
  isSaved,
  onClose,
  onToggleSave,
  onSkip,
  onShare,
}: BookDetailSheetProps) {
  const [fetchedDesc, setFetchedDesc] = useState<string | null>(null);
  const [loadingDesc, setLoadingDesc] = useState(false);

  useEffect(() => {
    if (!book) {
      setFetchedDesc(null);
      setLoadingDesc(false);
      return;
    }
    if (book.description) {
      setFetchedDesc(book.description);
      setLoadingDesc(false);
      return;
    }
    if (book.source !== 'openlibrary') {
      setFetchedDesc(null);
      setLoadingDesc(false);
      return;
    }

    let cancelled = false;
    setLoadingDesc(true);
    setFetchedDesc(null);
    fetchBookDescription(book.id)
      .then((desc) => {
        if (!cancelled) setFetchedDesc(desc);
      })
      .finally(() => {
        if (!cancelled) setLoadingDesc(false);
      });

    return () => {
      cancelled = true;
    };
  }, [book]);

  const synopsis = fetchedDesc ?? book?.firstSentence ?? null;

  return (
    <DraggableSheet
      visible={Boolean(book)}
      title="Book details"
      palette={palette}
      serifFont={serifFont}
      onClose={onClose}
    >
      {book ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.heroRow}>
            <BookCover book={book} width={116} height={174} serifFont={serifFont} />
            <View style={styles.heroMeta}>
              <Text
                style={[
                  styles.bookTitle,
                  { color: palette.ink, fontFamily: serifFont },
                ]}
              >
                {book.title || 'Untitled'}
              </Text>
              <Text style={[styles.bookAuthor, { color: palette.mutedInk }]}>
                {book.authors.length > 0 ? book.authors.join(', ') : 'Unknown author'}
              </Text>

              <View style={styles.factsWrap}>
                {typeof book.firstPublishYear === 'number' ? (
                  <View style={[styles.factBadge, { backgroundColor: palette.linen }]}>
                    <Text style={[styles.factText, { color: palette.ink }]}>
                      First published {book.firstPublishYear}
                    </Text>
                  </View>
                ) : null}
                {typeof book.pageCount === 'number' && book.pageCount > 0 ? (
                  <View style={[styles.factBadge, { backgroundColor: palette.linen }]}>
                    <Text style={[styles.factText, { color: palette.ink }]}>
                      {formatCountLabel(book.pageCount, 'page', 'pages')}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          </View>

          <View style={styles.actionRow}>
            <PressableScale
              onPress={() => onToggleSave(book)}
              style={styles.saveWrap}
              contentStyle={[
                styles.actionBtn,
                {
                  backgroundColor: isSaved ? palette.bookmarkTint : palette.cloth,
                },
              ]}
            >
              <Feather
                name="bookmark"
                size={16}
                color={isSaved ? palette.bookmark : palette.onCloth}
              />
              <Text
                style={[
                  styles.actionBtnText,
                  { color: isSaved ? palette.bookmark : palette.onCloth },
                ]}
              >
                {isSaved ? 'Saved on shelf' : 'Save to shelf'}
              </Text>
            </PressableScale>

            <PressableScale
              onPress={() => onShare(book)}
              accessibilityLabel="Share book"
              contentStyle={[styles.iconBtn, { backgroundColor: palette.linen }]}
            >
              <Feather name="share" size={16} color={palette.ink} />
            </PressableScale>

            <PressableScale
              onPress={() => {
                onSkip(book);
                onClose();
              }}
              accessibilityLabel="Skip book"
              contentStyle={[styles.iconBtn, { backgroundColor: palette.linen }]}
            >
              <Feather name="eye-off" size={16} color={palette.mutedInk} />
            </PressableScale>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionHeading, { color: palette.ink }]}>Synopsis</Text>
            {loadingDesc ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={palette.cloth} />
                <Text style={[styles.bodyText, { color: palette.mutedInk }]}>
                  Loading synopsis from Open Library...
                </Text>
              </View>
            ) : synopsis ? (
              <Text style={[styles.bodyText, { color: palette.ink }]}>{synopsis}</Text>
            ) : (
              <Text style={[styles.bodyText, { color: palette.mutedInk }]}>
                No synopsis is listed on Open Library for this edition yet.
              </Text>
            )}
          </View>

          {book.subjects.length > 0 ? (
            <View style={styles.section}>
              <Text style={[styles.sectionHeading, { color: palette.ink }]}>Subjects</Text>
              <View style={styles.subjectWrap}>
                {book.subjects.slice(0, 10).map((subject, idx) => (
                  <View
                    key={`${book.id}-detail-sub-${idx}`}
                    style={[styles.subjectChip, { borderColor: palette.linenBorder }]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[styles.subjectText, { color: palette.mutedInk }]}
                    >
                      {subject}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <PressableScale
            onPress={() => Linking.openURL(book.openLibraryUrl).catch(() => {})}
            contentStyle={[
              styles.externalLinkBtn,
              { backgroundColor: palette.linen, borderColor: palette.linenBorder },
            ]}
          >
            <Feather name="external-link" size={15} color={palette.cloth} />
            <Text style={[styles.externalLinkText, { color: palette.cloth }]}>
              View edition on Open Library
            </Text>
          </PressableScale>
        </ScrollView>
      ) : null}
    </DraggableSheet>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 540,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 18,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
  },
  heroMeta: {
    flex: 1,
    minWidth: 0,
    gap: 8,
  },
  bookTitle: {
    fontSize: 23,
    lineHeight: 28,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  bookAuthor: {
    fontSize: 15,
    lineHeight: 21,
  },
  factsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  factBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
  },
  factText: {
    fontSize: 12,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  saveWrap: {
    flex: 1,
  },
  actionBtn: {
    height: 44,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  actionBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    gap: 8,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '600',
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bodyText: {
    fontSize: 15,
    lineHeight: 23,
  },
  subjectWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  subjectChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    maxWidth: 220,
  },
  subjectText: {
    fontSize: 12,
  },
  externalLinkBtn: {
    height: 44,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  externalLinkText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
