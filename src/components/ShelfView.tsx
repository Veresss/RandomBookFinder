import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatCountLabel } from '../data/filters';
import type { ThemePalette } from '../hooks/useTheme';
import type { Book, SkippedEntry } from '../types/book';
import { BookCover } from './BookCover';
import { PressableScale } from './PressableScale';

interface ShelfViewProps {
  savedBooks: Book[];
  skippedBooks: SkippedEntry[];
  palette: ThemePalette;
  serifFont?: string;
  onOpenDetail: (book: Book) => void;
  onRemoveSaved: (book: Book) => void;
  onShareBook: (book: Book) => void;
  onShareShelf: () => void;
  onUnskip: (id: string) => void;
  onClearSkipped: () => void;
  onGoToDraw: () => void;
}

export function ShelfView({
  savedBooks,
  skippedBooks,
  palette,
  serifFont,
  onOpenDetail,
  onRemoveSaved,
  onShareBook,
  onShareShelf,
  onUnskip,
  onClearSkipped,
  onGoToDraw,
}: ShelfViewProps) {
  const [skippedExpanded, setSkippedExpanded] = useState(false);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          <Text style={[styles.heading, { color: palette.ink, fontFamily: serifFont }]}>
            Reading shelf
          </Text>
          <Text style={[styles.subheading, { color: palette.mutedInk }]}>
            {formatCountLabel(savedBooks.length, 'saved book', 'saved books')}
          </Text>
        </View>

        {savedBooks.length > 0 ? (
          <PressableScale
            onPress={onShareShelf}
            accessibilityRole="button"
            accessibilityLabel="Share reading shelf"
            contentStyle={[
              styles.shareShelfBtn,
              { backgroundColor: palette.linen, borderColor: palette.linenBorder },
            ]}
          >
            <Feather name="share" size={15} color={palette.ink} />
            <Text style={[styles.shareShelfText, { color: palette.ink }]}>Share list</Text>
          </PressableScale>
        ) : null}
      </View>

      {savedBooks.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: palette.folio, borderColor: palette.linenBorder },
          ]}
        >
          <Feather name="bookmark" size={26} color={palette.mutedInk} />
          <Text style={[styles.emptyTitle, { color: palette.ink, fontFamily: serifFont }]}>
            Your reading shelf is empty
          </Text>
          <Text style={[styles.emptyCopy, { color: palette.mutedInk }]}>
            Tap Save on any drawn book to keep it here for later, even offline.
          </Text>
          <PressableScale
            onPress={onGoToDraw}
            contentStyle={[styles.goDrawBtn, { backgroundColor: palette.cloth }]}
          >
            <Text style={[styles.goDrawText, { color: palette.onCloth }]}>
              Draw books
            </Text>
          </PressableScale>
        </View>
      ) : (
        <View style={styles.list}>
          {savedBooks.map((book) => (
            <View
              key={book.id}
              style={[
                styles.rowCard,
                { backgroundColor: palette.folio, borderColor: palette.linenBorder },
              ]}
            >
              <Pressable
                onPress={() => onOpenDetail(book)}
                style={styles.rowMain}
                accessibilityRole="button"
                accessibilityLabel={`Open ${book.title}`}
              >
                <BookCover book={book} width={56} height={84} serifFont={serifFont} />
                <View style={styles.rowMeta}>
                  <Text
                    numberOfLines={2}
                    style={[
                      styles.rowTitle,
                      { color: palette.ink, fontFamily: serifFont },
                    ]}
                  >
                    {book.title || 'Untitled'}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.rowAuthor, { color: palette.mutedInk }]}
                  >
                    {book.authors.length > 0 ? book.authors.join(', ') : 'Unknown author'}
                  </Text>
                  <View style={styles.rowFacts}>
                    {typeof book.firstPublishYear === 'number' ? (
                      <Text style={[styles.rowFactText, { color: palette.mutedInk }]}>
                        {book.firstPublishYear}
                      </Text>
                    ) : null}
                    {typeof book.pageCount === 'number' && book.pageCount > 0 ? (
                      <Text style={[styles.rowFactText, { color: palette.mutedInk }]}>
                        {formatCountLabel(book.pageCount, 'page', 'pages')}
                      </Text>
                    ) : null}
                  </View>
                </View>
              </Pressable>

              <View style={styles.rowActions}>
                <PressableScale
                  onPress={() => onShareBook(book)}
                  accessibilityLabel={`Share ${book.title}`}
                  contentStyle={[styles.iconBtn, { backgroundColor: palette.linen }]}
                >
                  <Feather name="share" size={15} color={palette.ink} />
                </PressableScale>
                <PressableScale
                  onPress={() => onRemoveSaved(book)}
                  accessibilityLabel={`Remove ${book.title} from shelf`}
                  contentStyle={[styles.iconBtn, { backgroundColor: palette.bookmarkTint }]}
                >
                  <Feather name="trash-2" size={15} color={palette.bookmark} />
                </PressableScale>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Expandable Skipped Books Drawer */}
      <View
        style={[
          styles.skippedSection,
          { backgroundColor: palette.folio, borderColor: palette.linenBorder },
        ]}
      >
        <Pressable
          onPress={() => setSkippedExpanded((v) => !v)}
          accessibilityRole="button"
          style={styles.skippedHeader}
        >
          <View style={styles.skippedHeaderLeft}>
            <Feather name="eye-off" size={16} color={palette.mutedInk} />
            <Text style={[styles.skippedTitle, { color: palette.ink }]}>
              Skipped books ({skippedBooks.length})
            </Text>
          </View>
          <Feather
            name={skippedExpanded ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={palette.mutedInk}
          />
        </Pressable>

        {skippedExpanded ? (
          <View style={[styles.skippedBody, { borderTopColor: palette.linen }]}>
            {skippedBooks.length === 0 ? (
              <Text style={[styles.skippedEmpty, { color: palette.mutedInk }]}>
                Books you skip stay out of future draws. None skipped yet.
              </Text>
            ) : (
              <>
                {skippedBooks.map((item) => (
                  <View key={item.id} style={styles.skippedRow}>
                    <View style={styles.skippedMeta}>
                      <Text
                        numberOfLines={1}
                        style={[styles.skippedBookTitle, { color: palette.ink }]}
                      >
                        {item.title}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[styles.skippedBookAuthor, { color: palette.mutedInk }]}
                      >
                        {item.author}
                      </Text>
                    </View>
                    <PressableScale
                      onPress={() => onUnskip(item.id)}
                      contentStyle={[styles.undoBtn, { backgroundColor: palette.linen }]}
                    >
                      <Text style={[styles.undoBtnText, { color: palette.ink }]}>Undo</Text>
                    </PressableScale>
                  </View>
                ))}
                <PressableScale
                  onPress={onClearSkipped}
                  contentStyle={[
                    styles.clearAllSkippedBtn,
                    { borderColor: palette.linenBorder },
                  ]}
                >
                  <Text style={[styles.clearAllSkippedText, { color: palette.mutedInk }]}>
                    Allow all skipped books again
                  </Text>
                </PressableScale>
              </>
            )}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
    maxWidth: 760,
    width: '100%',
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  heading: {
    fontSize: 28,
    lineHeight: 33,
    fontWeight: '600',
    letterSpacing: -0.5,
  },
  subheading: {
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  shareShelfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
  },
  shareShelfText: {
    fontSize: 13,
    fontWeight: '600',
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyCopy: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 320,
  },
  goDrawBtn: {
    marginTop: 6,
    paddingHorizontal: 20,
    height: 44,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goDrawText: {
    fontSize: 14,
    fontWeight: '700',
  },
  list: {
    gap: 10,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 13,
    borderWidth: 1,
    padding: 12,
    gap: 10,
  },
  rowMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  rowMeta: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  rowTitle: {
    fontSize: 17,
    lineHeight: 21,
    fontWeight: '600',
  },
  rowAuthor: {
    fontSize: 13,
  },
  rowFacts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 2,
  },
  rowFactText: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  rowActions: {
    flexDirection: 'row',
    gap: 6,
    flexShrink: 0,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skippedSection: {
    borderRadius: 13,
    borderWidth: 1,
    overflow: 'hidden',
    marginTop: 6,
  },
  skippedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  skippedHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  skippedTitle: {
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  skippedBody: {
    borderTopWidth: 1,
    padding: 14,
    gap: 10,
  },
  skippedEmpty: {
    fontSize: 13,
    lineHeight: 19,
  },
  skippedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  skippedMeta: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  skippedBookTitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  skippedBookAuthor: {
    fontSize: 12,
  },
  undoBtn: {
    paddingHorizontal: 12,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  undoBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  clearAllSkippedBtn: {
    marginTop: 4,
    borderWidth: 1,
    borderRadius: 9,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearAllSkippedText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
