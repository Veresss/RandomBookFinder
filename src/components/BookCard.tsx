import { Feather } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatCountLabel, getSpineColor } from '../data/filters';
import type { ThemePalette } from '../hooks/useTheme';
import type { Book } from '../types/book';
import { BookCover } from './BookCover';
import { PressableScale } from './PressableScale';

interface BookCardProps {
  book: Book;
  palette: ThemePalette;
  serifFont?: string;
  isSaved: boolean;
  isRerolling?: boolean;
  variant: 'deck' | 'spread';
  onOpenDetail: (book: Book) => void;
  onToggleSave: (book: Book) => void;
  onReroll?: (book: Book) => void;
  onSkip?: (book: Book) => void;
  onShare: (book: Book) => void;
}

export function BookCard({
  book,
  palette,
  serifFont,
  isSaved,
  isRerolling = false,
  variant,
  onOpenDetail,
  onToggleSave,
  onReroll,
  onSkip,
  onShare,
}: BookCardProps) {
  const spineColor = getSpineColor(book.id);
  const isDeck = variant === 'deck';
  const coverW = isDeck ? 112 : 92;
  const coverH = isDeck ? 168 : 138;
  const authorLine = book.authors.length > 0 ? book.authors.join(', ') : 'Unknown author';
  const visibleSubjects = book.subjects.slice(0, 2);
  const extraSubjects = Math.max(0, book.subjects.length - visibleSubjects.length);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.folio,
          borderColor: palette.linenBorder,
          shadowColor: palette.cardShadow,
        },
        isDeck ? styles.deckCard : styles.spreadCard,
      ]}
    >
      {/* Subtle bookbinding edge accent */}
      <View style={[styles.edgeAccent, { backgroundColor: spineColor }]} />

      <Pressable
        onPress={() => onOpenDetail(book)}
        accessibilityRole="button"
        accessibilityLabel={`Open details for ${book.title}`}
        style={styles.bodyPressable}
      >
        <View style={styles.topRow}>
          <BookCover book={book} width={coverW} height={coverH} serifFont={serifFont} />

          <View style={styles.metaColumn}>
            <Text
              numberOfLines={3}
              style={[
                styles.title,
                {
                  color: palette.ink,
                  fontFamily: serifFont,
                  fontSize: isDeck ? 21 : 19,
                  lineHeight: isDeck ? 26 : 24,
                },
              ]}
            >
              {book.title || 'Untitled'}
            </Text>

            <Text
              numberOfLines={2}
              style={[styles.author, { color: palette.mutedInk }]}
            >
              {authorLine}
            </Text>

            <View style={styles.factsRow}>
              {typeof book.firstPublishYear === 'number' ? (
                <View style={[styles.factPill, { backgroundColor: palette.linen }]}>
                  <Text style={[styles.factText, { color: palette.ink }]}>
                    {book.firstPublishYear}
                  </Text>
                </View>
              ) : null}

              {typeof book.pageCount === 'number' && book.pageCount > 0 ? (
                <View style={[styles.factPill, { backgroundColor: palette.linen }]}>
                  <Text style={[styles.factText, { color: palette.ink }]}>
                    {formatCountLabel(book.pageCount, 'page', 'pages')}
                  </Text>
                </View>
              ) : null}
            </View>

            {visibleSubjects.length > 0 ? (
              <View style={styles.subjectsRow}>
                {visibleSubjects.map((subject, idx) => (
                  <View
                    key={`${book.id}-sub-${idx}`}
                    style={[
                      styles.subjectChip,
                      { borderColor: palette.linenBorder },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[styles.subjectText, { color: palette.mutedInk }]}
                    >
                      {subject}
                    </Text>
                  </View>
                ))}
                {extraSubjects > 0 ? (
                  <Text style={[styles.moreSubjects, { color: palette.mutedInk }]}>
                    +{extraSubjects}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>
        </View>

        {book.firstSentence || book.description ? (
          <Text
            numberOfLines={2}
            style={[styles.blurb, { color: palette.mutedInk }]}
          >
            {book.description ?? book.firstSentence}
          </Text>
        ) : null}
      </Pressable>

      <View style={[styles.actionBar, { borderTopColor: palette.linen }]}>
        <PressableScale
          onPress={() => onToggleSave(book)}
          accessibilityRole="button"
          accessibilityLabel={isSaved ? `Remove ${book.title} from shelf` : `Save ${book.title}`}
          contentStyle={[
            styles.actionButton,
            styles.primaryAction,
            {
              backgroundColor: isSaved ? palette.bookmarkTint : palette.linen,
            },
          ]}
        >
          <Feather
            name="bookmark"
            size={15}
            color={isSaved ? palette.bookmark : palette.ink}
          />
          <Text
            numberOfLines={1}
            style={[
              styles.actionLabel,
              { color: isSaved ? palette.bookmark : palette.ink },
            ]}
          >
            {isSaved ? 'Saved' : 'Save'}
          </Text>
        </PressableScale>

        {onReroll ? (
          <PressableScale
            onPress={() => onReroll(book)}
            disabled={isRerolling}
            accessibilityRole="button"
            accessibilityLabel={`Re-roll ${book.title}`}
            contentStyle={[styles.actionButton, { backgroundColor: palette.linen }]}
          >
            {isRerolling ? (
              <ActivityIndicator size="small" color={palette.cloth} />
            ) : (
              <Feather name="refresh-cw" size={15} color={palette.ink} />
            )}
            <Text numberOfLines={1} style={[styles.actionLabel, { color: palette.ink }]}>
              Swap
            </Text>
          </PressableScale>
        ) : null}

        {onSkip ? (
          <PressableScale
            onPress={() => onSkip(book)}
            accessibilityRole="button"
            accessibilityLabel={`Skip ${book.title}`}
            contentStyle={[styles.iconOnlyButton, { backgroundColor: palette.linen }]}
          >
            <Feather name="eye-off" size={15} color={palette.mutedInk} />
          </PressableScale>
        ) : null}

        <PressableScale
          onPress={() => onShare(book)}
          accessibilityRole="button"
          accessibilityLabel={`Share ${book.title}`}
          contentStyle={[styles.iconOnlyButton, { backgroundColor: palette.linen }]}
        >
          <Feather name="share" size={15} color={palette.mutedInk} />
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 4,
  },
  deckCard: {
    width: '100%',
  },
  spreadCard: {
    flex: 1,
    justifyContent: 'space-between',
  },
  edgeAccent: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 5,
    zIndex: 2,
  },
  bodyPressable: {
    paddingTop: 16,
    paddingBottom: 14,
    paddingLeft: 18,
    paddingRight: 16,
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  metaColumn: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  title: {
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  author: {
    fontSize: 14,
    lineHeight: 19,
  },
  factsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  factPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  factText: {
    fontSize: 12,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  subjectsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  subjectChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    maxWidth: 150,
  },
  subjectText: {
    fontSize: 11,
  },
  moreSubjects: {
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  blurb: {
    fontSize: 13,
    lineHeight: 19,
  },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 18,
    paddingRight: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  primaryAction: {
    flex: 1,
  },
  iconOnlyButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
});
