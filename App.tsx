import {
  Newsreader_500Medium,
  Newsreader_600SemiBold,
  useFonts,
} from '@expo-google-fonts/newsreader';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookCard } from './src/components/BookCard';
import { BookDetailSheet } from './src/components/BookDetailSheet';
import { BreakUiToggle } from './src/components/BreakUiToggle';
import { FilterBar } from './src/components/FilterBar';
import { FilterSheet } from './src/components/FilterSheet';
import { PressableScale } from './src/components/PressableScale';
import { ShelfView } from './src/components/ShelfView';
import { SwipeableDeck } from './src/components/SwipeableDeck';
import { getBreakUiBooks } from './src/data/breakUiFixtures';
import { DEFAULT_FILTERS, getActiveAdvancedChips } from './src/data/filters';
import { useLibrary } from './src/hooks/useLibrary';
import { useTheme } from './src/hooks/useTheme';
import { drawBooks } from './src/services/openLibrary';
import type { Book, BreakUiMode, FilterState, RelaxationSuggestion } from './src/types/book';
import { hapticLight, hapticSelection, hapticSuccess } from './src/utils/haptics';
import { shareBooks } from './src/utils/shareBook';

type TabKey = 'draw' | 'shelf';
type DesktopPresentation = 'spread' | 'deck';

function readInitialBreakUiMode(): BreakUiMode {
  if (!__DEV__ || Platform.OS !== 'web' || typeof window === 'undefined') {
    return 'live';
  }
  const param = new URLSearchParams(window.location.search).get('data');
  if (
    param === 'demo' ||
    param === 'worst' ||
    param === 'empty' ||
    param === 'one' ||
    param === 'huge'
  ) {
    return param;
  }
  return 'live';
}

function FolioShell() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { palette, isDark, toggleTheme } = useTheme();
  const library = useLibrary();

  const [fontsLoaded] = useFonts({
    Newsreader_500Medium,
    Newsreader_600SemiBold,
  });
  const serifFont = fontsLoaded
    ? 'Newsreader_600SemiBold'
    : Platform.select({ ios: 'Georgia', android: 'serif', web: 'Georgia, serif' });

  const isWide = width >= 768;
  const spreadColumns = width >= 1060 ? 3 : 2;

  const [activeTab, setActiveTab] = useState<TabKey>('draw');
  const [desktopView, setDesktopView] = useState<DesktopPresentation>('spread');
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [liveBooks, setLiveBooks] = useState<Book[]>([]);
  const [deckIndex, setDeckIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [rerollingId, setRerollingId] = useState<string | null>(null);
  const [offlineFallback, setOfflineFallback] = useState(false);
  const [shortfallReason, setShortfallReason] = useState<string | undefined>(undefined);
  const [suggestedRelaxation, setSuggestedRelaxation] = useState<
    RelaxationSuggestion | undefined
  >(undefined);

  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [detailBook, setDetailBook] = useState<Book | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [breakUiMode, setBreakUiMode] = useState<BreakUiMode>(readInitialBreakUiMode);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2400);
  }, []);

  const handleSelectBreakUiMode = useCallback((nextMode: BreakUiMode) => {
    setBreakUiMode(nextMode);
    setDeckIndex(0);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (nextMode === 'live') {
        url.searchParams.delete('data');
      } else {
        url.searchParams.set('data', nextMode);
      }
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  const runDraw = useCallback(
    async (targetFilters: FilterState) => {
      if (breakUiMode !== 'live') {
        handleSelectBreakUiMode('live');
      }
      setIsLoading(true);
      const result = await drawBooks(targetFilters, library.skippedIds);
      setLiveBooks(result.books);
      setDeckIndex(0);
      setOfflineFallback(result.offlineFallback);
      setShortfallReason(result.shortfallReason);
      setSuggestedRelaxation(result.suggestedRelaxation);
      setIsLoading(false);
      if (result.books.length > 0) {
        hapticSuccess();
      }
    },
    [breakUiMode, handleSelectBreakUiMode, library.skippedIds],
  );

  // Initial draw once persisted skipped IDs finish loading
  const didInitialDraw = useRef(false);
  useEffect(() => {
    if (!library.isReady || didInitialDraw.current) return;
    didInitialDraw.current = true;
    if (breakUiMode === 'live') {
      runDraw(DEFAULT_FILTERS);
    }
  }, [breakUiMode, library.isReady, runDraw]);

  const displayedBooks = useMemo(() => {
    if (breakUiMode === 'live') return liveBooks;
    return getBreakUiBooks(breakUiMode);
  }, [breakUiMode, liveBooks]);

  const displayedOffline = breakUiMode === 'live' ? offlineFallback : false;
  const displayedShortfall = breakUiMode === 'live' ? shortfallReason : undefined;
  const displayedRelaxation = breakUiMode === 'live' ? suggestedRelaxation : undefined;

  const handleChangeFilters = useCallback((patch: Partial<FilterState>) => {
    setFilters((prev) => {
      const next = { ...prev, ...patch };
      // If user switches Book Type to fiction/nonfiction and selected genre belongs to the other group, clear genre
      if (patch.bookType && patch.bookType !== 'all' && next.genre !== 'any') {
        next.genre = 'any';
      }
      return next;
    });
  }, []);

  const handleApplyRelaxation = useCallback(
    (patch: Partial<FilterState>) => {
      const next = { ...filters, ...patch };
      setFilters(next);
      runDraw(next);
    },
    [filters, runDraw],
  );

  const handleToggleSave = useCallback(
    (book: Book) => {
      const savedNow = library.toggleSave(book);
      hapticLight();
      showToast(savedNow ? 'Saved to reading shelf' : 'Removed from shelf');
    },
    [library, showToast],
  );

  const handleReroll = useCallback(
    async (bookToReplace: Book) => {
      if (breakUiMode !== 'live') {
        showToast('Switch to Live mode to re-roll from Open Library');
        return;
      }
      setRerollingId(bookToReplace.id);
      const exclude = new Set<string>(library.skippedIds);
      for (const b of liveBooks) exclude.add(b.id);

      const singleResult = await drawBooks({ ...filters, count: 1 }, exclude);
      setRerollingId(null);

      if (singleResult.books.length === 0) {
        showToast('No other matching book found for these filters');
        return;
      }

      const replacement = singleResult.books[0];
      setLiveBooks((prev) =>
        prev.map((item) => (item.id === bookToReplace.id ? replacement : item)),
      );
      hapticLight();
    },
    [breakUiMode, filters, library.skippedIds, liveBooks, showToast],
  );

  const handleSkip = useCallback(
    (bookToSkip: Book) => {
      library.skipBook(bookToSkip);
      hapticLight();
      if (breakUiMode === 'live') {
        setLiveBooks((prev) => {
          const next = prev.filter((item) => item.id !== bookToSkip.id);
          setDeckIndex((idx) => (next.length === 0 ? 0 : idx % next.length));
          return next;
        });
      }
      showToast('Skipped — won’t show up in future draws');
    },
    [breakUiMode, library, showToast],
  );

  const handleShareSingle = useCallback(
    async (book: Book) => {
      const outcome = await shareBooks([book]);
      if (outcome === 'copied') showToast('Copied book details to clipboard');
    },
    [showToast],
  );

  const handleShareStack = useCallback(async () => {
    const outcome = await shareBooks(displayedBooks);
    if (outcome === 'copied') showToast('Copied drawn stack to clipboard');
  }, [displayedBooks, showToast]);

  const handleShareShelf = useCallback(async () => {
    const outcome = await shareBooks(library.savedBooks);
    if (outcome === 'copied') showToast('Copied reading shelf to clipboard');
  }, [library.savedBooks, showToast]);

  const activeAdvancedCount = getActiveAdvancedChips(filters).length;
  const showDeck = !isWide || desktopView === 'deck';

  // Build rows for wide spread grid so cards stay equal-height per row
  const spreadRows = useMemo(() => {
    const rows: Book[][] = [];
    for (let i = 0; i < displayedBooks.length; i += spreadColumns) {
      rows.push(displayedBooks.slice(i, i + spreadColumns));
    }
    return rows;
  }, [displayedBooks, spreadColumns]);

  return (
    <View style={[styles.screen, { backgroundColor: palette.paper }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Top Navigation Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top, 12) + 6,
            backgroundColor: palette.translucentBar,
            borderBottomColor: palette.linenBorder,
          },
        ]}
      >
        <View style={styles.headerInner}>
          <View style={styles.brandRow}>
            <View style={[styles.brandMark, { backgroundColor: palette.cloth }]}>
              <Feather name="book-open" size={16} color={palette.onCloth} />
            </View>
            <Text style={[styles.brandName, { color: palette.ink, fontFamily: serifFont }]}>
              Folio
            </Text>
          </View>

          {isWide ? (
            <View
              style={[
                styles.topTabs,
                { backgroundColor: palette.linen, borderColor: palette.linenBorder },
              ]}
            >
              <Pressable
                onPress={() => setActiveTab('draw')}
                accessibilityRole="tab"
                accessibilityState={{ selected: activeTab === 'draw' }}
                style={[
                  styles.topTabBtn,
                  activeTab === 'draw' && { backgroundColor: palette.folio },
                ]}
              >
                <Text
                  style={[
                    styles.topTabText,
                    { color: activeTab === 'draw' ? palette.ink : palette.mutedInk },
                  ]}
                >
                  Draw
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setActiveTab('shelf')}
                accessibilityRole="tab"
                accessibilityState={{ selected: activeTab === 'shelf' }}
                style={[
                  styles.topTabBtn,
                  activeTab === 'shelf' && { backgroundColor: palette.folio },
                ]}
              >
                <Text
                  style={[
                    styles.topTabText,
                    { color: activeTab === 'shelf' ? palette.ink : palette.mutedInk },
                  ]}
                >
                  Shelf ({library.savedBooks.length})
                </Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.headerActions}>
            {!isWide && activeTab === 'draw' ? (
              <PressableScale
                onPress={() => {
                  hapticSelection();
                  setFilterSheetOpen(true);
                }}
                accessibilityRole="button"
                accessibilityLabel="Open more filters"
                contentStyle={[
                  styles.headerPillBtn,
                  {
                    backgroundColor:
                      activeAdvancedCount > 0 ? palette.clothTint : palette.linen,
                    borderColor:
                      activeAdvancedCount > 0 ? palette.cloth : palette.linenBorder,
                  },
                ]}
              >
                <Feather
                  name="sliders"
                  size={15}
                  color={activeAdvancedCount > 0 ? palette.cloth : palette.ink}
                />
                <Text
                  style={[
                    styles.headerPillText,
                    { color: activeAdvancedCount > 0 ? palette.cloth : palette.ink },
                  ]}
                >
                  Filters{activeAdvancedCount > 0 ? ` (${activeAdvancedCount})` : ''}
                </Text>
              </PressableScale>
            ) : null}

            {isWide && activeTab === 'draw' ? (
              <View
                style={[
                  styles.viewToggle,
                  { backgroundColor: palette.linen, borderColor: palette.linenBorder },
                ]}
              >
                <Pressable
                  onPress={() => setDesktopView('spread')}
                  accessibilityRole="button"
                  accessibilityLabel="Spread view"
                  style={[
                    styles.viewToggleBtn,
                    desktopView === 'spread' && { backgroundColor: palette.folio },
                  ]}
                >
                  <Feather
                    name="grid"
                    size={14}
                    color={desktopView === 'spread' ? palette.ink : palette.mutedInk}
                  />
                  <Text
                    style={[
                      styles.viewToggleText,
                      { color: desktopView === 'spread' ? palette.ink : palette.mutedInk },
                    ]}
                  >
                    Spread
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setDesktopView('deck')}
                  accessibilityRole="button"
                  accessibilityLabel="Deck view"
                  style={[
                    styles.viewToggleBtn,
                    desktopView === 'deck' && { backgroundColor: palette.folio },
                  ]}
                >
                  <Feather
                    name="layers"
                    size={14}
                    color={desktopView === 'deck' ? palette.ink : palette.mutedInk}
                  />
                  <Text
                    style={[
                      styles.viewToggleText,
                      { color: desktopView === 'deck' ? palette.ink : palette.mutedInk },
                    ]}
                  >
                    Deck
                  </Text>
                </Pressable>
              </View>
            ) : null}

            <PressableScale
              onPress={() => {
                hapticSelection();
                toggleTheme();
              }}
              accessibilityRole="button"
              accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              contentStyle={[
                styles.themeBtn,
                { backgroundColor: palette.linen, borderColor: palette.linenBorder },
              ]}
            >
              <Feather name={isDark ? 'sun' : 'moon'} size={16} color={palette.ink} />
            </PressableScale>
          </View>
        </View>
      </View>

      {/* Main Content */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingBottom: (isWide ? 72 : 120) + insets.bottom,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.pageMaxWidth}>
          {activeTab === 'draw' ? (
            <View style={styles.drawLayout}>
              <FilterBar
                filters={filters}
                palette={palette}
                isLoading={isLoading}
                isWide={isWide}
                offlineFallback={displayedOffline}
                shortfallReason={displayedShortfall}
                suggestedRelaxation={displayedRelaxation}
                onChangeFilters={handleChangeFilters}
                onOpenFilterSheet={() => setFilterSheetOpen(true)}
                onDraw={() => runDraw(filters)}
                onApplyRelaxation={handleApplyRelaxation}
              />

              {/* Results Stage */}
              <View style={styles.stageSection}>
                {displayedBooks.length > 0 ? (
                  <View style={styles.stageHeader}>
                    <Text style={[styles.stageSummary, { color: palette.mutedInk }]}>
                      {displayedBooks.length === 1
                        ? '1 book on the table'
                        : `${new Intl.NumberFormat().format(displayedBooks.length)} books on the table`}
                    </Text>
                    <PressableScale
                      onPress={handleShareStack}
                      contentStyle={styles.shareStackLink}
                    >
                      <Feather name="share" size={14} color={palette.cloth} />
                      <Text style={[styles.shareStackText, { color: palette.cloth }]}>
                        Share stack
                      </Text>
                    </PressableScale>
                  </View>
                ) : null}

                {isLoading && displayedBooks.length === 0 ? (
                  <View
                    style={[
                      styles.skeletonCard,
                      { backgroundColor: palette.folio, borderColor: palette.linenBorder },
                    ]}
                  >
                    <Text style={[styles.skeletonTitle, { color: palette.ink, fontFamily: serifFont }]}>
                      Pulling books from the stacks...
                    </Text>
                    <Text style={[styles.skeletonSub, { color: palette.mutedInk }]}>
                      Checking Open Library editions against your filters.
                    </Text>
                  </View>
                ) : displayedBooks.length === 0 ? (
                  <View
                    style={[
                      styles.emptyState,
                      { backgroundColor: palette.folio, borderColor: palette.linenBorder },
                    ]}
                  >
                    <Feather name="book" size={28} color={palette.mutedInk} />
                    <Text
                      style={[
                        styles.emptyTitle,
                        { color: palette.ink, fontFamily: serifFont },
                      ]}
                    >
                      No books matched these filters
                    </Text>
                    <Text style={[styles.emptyCopy, { color: palette.mutedInk }]}>
                      Try relaxing one constraint or draw with broader filters.
                    </Text>
                    <PressableScale
                      onPress={() => {
                        setFilters(DEFAULT_FILTERS);
                        runDraw(DEFAULT_FILTERS);
                      }}
                      contentStyle={[styles.resetBtn, { backgroundColor: palette.cloth }]}
                    >
                      <Text style={[styles.resetBtnText, { color: palette.onCloth }]}>
                        Reset filters and draw
                      </Text>
                    </PressableScale>
                  </View>
                ) : showDeck ? (
                  <SwipeableDeck
                    books={displayedBooks}
                    activeIndex={deckIndex}
                    palette={palette}
                    serifFont={serifFont}
                    savedIds={library.savedIds}
                    rerollingId={rerollingId}
                    onChangeIndex={setDeckIndex}
                    onOpenDetail={setDetailBook}
                    onToggleSave={handleToggleSave}
                    onReroll={handleReroll}
                    onSkip={handleSkip}
                    onShare={handleShareSingle}
                  />
                ) : (
                  <View style={styles.spreadGrid}>
                    {spreadRows.map((row, rowIdx) => (
                      <View key={`row-${rowIdx}`} style={styles.spreadRow}>
                        {row.map((book) => (
                          <View key={book.id} style={styles.spreadCell}>
                            <BookCard
                              book={book}
                              palette={palette}
                              serifFont={serifFont}
                              isSaved={library.savedIds.has(book.id)}
                              isRerolling={rerollingId === book.id}
                              variant="spread"
                              onOpenDetail={setDetailBook}
                              onToggleSave={handleToggleSave}
                              onReroll={handleReroll}
                              onSkip={handleSkip}
                              onShare={handleShareSingle}
                            />
                          </View>
                        ))}
                        {row.length < spreadColumns
                          ? Array.from({ length: spreadColumns - row.length }).map((_, i) => (
                              <View key={`spacer-${rowIdx}-${i}`} style={styles.spreadCell} />
                            ))
                          : null}
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </View>
          ) : (
            <ShelfView
              savedBooks={library.savedBooks}
              skippedBooks={library.skippedBooks}
              palette={palette}
              serifFont={serifFont}
              onOpenDetail={setDetailBook}
              onRemoveSaved={handleToggleSave}
              onShareBook={handleShareSingle}
              onShareShelf={handleShareShelf}
              onUnskip={library.unskipBook}
              onClearSkipped={library.clearSkipped}
              onGoToDraw={() => setActiveTab('draw')}
            />
          )}
        </View>
      </ScrollView>

      {/* Bottom Tab Bar on Mobile (instant switch, animation: 'none' per animate-expo) */}
      {!isWide ? (
        <View
          style={[
            styles.bottomBar,
            {
              backgroundColor: palette.translucentBar,
              borderTopColor: palette.linenBorder,
              paddingBottom: Math.max(insets.bottom, 10),
            },
          ]}
        >
          <Pressable
            onPress={() => setActiveTab('draw')}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'draw' }}
            style={styles.bottomTab}
          >
            <Feather
              name="shuffle"
              size={20}
              color={activeTab === 'draw' ? palette.cloth : palette.mutedInk}
            />
            <Text
              style={[
                styles.bottomTabLabel,
                { color: activeTab === 'draw' ? palette.cloth : palette.mutedInk },
              ]}
            >
              Draw
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveTab('shelf')}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'shelf' }}
            style={styles.bottomTab}
          >
            <View style={styles.shelfIconWrap}>
              <Feather
                name="bookmark"
                size={20}
                color={activeTab === 'shelf' ? palette.cloth : palette.mutedInk}
              />
              {library.savedBooks.length > 0 ? (
                <View style={[styles.badge, { backgroundColor: palette.bookmark }]}>
                  <Text style={styles.badgeText}>
                    {library.savedBooks.length > 99 ? '99+' : library.savedBooks.length}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text
              style={[
                styles.bottomTabLabel,
                { color: activeTab === 'shelf' ? palette.cloth : palette.mutedInk },
              ]}
            >
              Shelf
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* Brief Toast */}
      {toast ? (
        <View
          pointerEvents="none"
          style={[
            styles.toastWrap,
            { bottom: (isWide ? 56 : 112) + insets.bottom },
          ]}
        >
          <View style={[styles.toastPill, { backgroundColor: palette.ink }]}>
            <Text style={[styles.toastText, { color: palette.paper }]}>{toast}</Text>
          </View>
        </View>
      ) : null}

      {/* Dev-only /break-ui stress-test toggle */}
      <BreakUiToggle
        mode={breakUiMode}
        bottomOffset={(isWide ? 14 : 68) + insets.bottom}
        onSelect={handleSelectBreakUiMode}
      />

      {/* Sheets */}
      <FilterSheet
        visible={filterSheetOpen}
        filters={filters}
        palette={palette}
        serifFont={serifFont}
        onChangeFilters={handleChangeFilters}
        onResetAdvanced={() =>
          setFilters((prev) => ({
            ...prev,
            genre: 'any',
            era: 'any',
            language: 'any',
            audience: 'any',
          }))
        }
        onApplyAndDraw={() => {
          setFilterSheetOpen(false);
          runDraw(filters);
        }}
        onClose={() => setFilterSheetOpen(false)}
      />

      <BookDetailSheet
        book={detailBook}
        palette={palette}
        serifFont={serifFont}
        isSaved={detailBook ? library.savedIds.has(detailBook.id) : false}
        onClose={() => setDetailBook(null)}
        onToggleSave={handleToggleSave}
        onSkip={handleSkip}
        onShare={handleShareSingle}
      />
    </View>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={styles.flexRoot}>
      <SafeAreaProvider>
        <FolioShell />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flexRoot: {
    flex: 1,
  },
  screen: {
    flex: 1,
  },
  header: {
    borderBottomWidth: 1,
    paddingBottom: 10,
    paddingHorizontal: 16,
  },
  headerInner: {
    maxWidth: 1120,
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  brandMark: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '600',
    letterSpacing: -0.5,
  },
  topTabs: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  topTabBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 7,
  },
  topTabText: {
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  headerPillText: {
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  viewToggle: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 3,
    gap: 2,
  },
  viewToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
  },
  viewToggleText: {
    fontSize: 12,
    fontWeight: '600',
  },
  themeBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  pageMaxWidth: {
    maxWidth: 1120,
    width: '100%',
    alignSelf: 'center',
  },
  drawLayout: {
    gap: 22,
  },
  stageSection: {
    gap: 14,
  },
  stageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  stageSummary: {
    fontSize: 13,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  shareStackLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  shareStackText: {
    fontSize: 13,
    fontWeight: '600',
  },
  skeletonCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 36,
    alignItems: 'center',
    gap: 8,
  },
  skeletonTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  skeletonSub: {
    fontSize: 14,
    textAlign: 'center',
  },
  emptyState: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 32,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontSize: 21,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyCopy: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 340,
  },
  resetBtn: {
    marginTop: 6,
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  spreadGrid: {
    gap: 16,
  },
  spreadRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 16,
  },
  spreadCell: {
    flex: 1,
    minWidth: 0,
  },
  bottomBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
    paddingHorizontal: 16,
  },
  bottomTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minHeight: 44,
  },
  shelfIconWrap: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -11,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  bottomTabLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  toastWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
    zIndex: 90,
  },
  toastPill: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  toastText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
