import { Feather } from '@expo/vector-icons';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  BOOK_TYPE_OPTIONS,
  formatCountLabel,
  getActiveAdvancedChips,
  LENGTH_OPTIONS,
  MAX_DRAW_COUNT,
  MIN_DRAW_COUNT,
} from '../data/filters';
import type { ThemePalette } from '../hooks/useTheme';
import type { FilterState, RelaxationSuggestion } from '../types/book';
import { hapticMedium, hapticSelection } from '../utils/haptics';
import { PressableScale } from './PressableScale';

interface FilterBarProps {
  filters: FilterState;
  palette: ThemePalette;
  isLoading: boolean;
  isWide: boolean;
  offlineFallback: boolean;
  shortfallReason?: string;
  suggestedRelaxation?: RelaxationSuggestion;
  onChangeFilters: (patch: Partial<FilterState>) => void;
  onOpenFilterSheet: () => void;
  onDraw: () => void;
  onApplyRelaxation: (patch: Partial<FilterState>) => void;
}

export function FilterBar({
  filters,
  palette,
  isLoading,
  isWide,
  offlineFallback,
  shortfallReason,
  suggestedRelaxation,
  onChangeFilters,
  onOpenFilterSheet,
  onDraw,
  onApplyRelaxation,
}: FilterBarProps) {
  const advancedChips = getActiveAdvancedChips(filters);

  const stepCount = (delta: number) => {
    const next = Math.min(MAX_DRAW_COUNT, Math.max(MIN_DRAW_COUNT, filters.count + delta));
    if (next !== filters.count) {
      hapticSelection();
      onChangeFilters({ count: next });
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.controlsRow, isWide && styles.controlsRowWide]}>
        {/* Count Stepper */}
        <View style={styles.controlGroup}>
          <Text style={[styles.controlLabel, { color: palette.mutedInk }]}>Books</Text>
          <View
            style={[
              styles.stepper,
              { backgroundColor: palette.linen, borderColor: palette.linenBorder },
            ]}
          >
            <PressableScale
              onPress={() => stepCount(-1)}
              disabled={filters.count <= MIN_DRAW_COUNT}
              accessibilityRole="button"
              accessibilityLabel="Decrease number of books"
              contentStyle={[
                styles.stepBtn,
                { opacity: filters.count <= MIN_DRAW_COUNT ? 0.35 : 1 },
              ]}
            >
              <Feather name="minus" size={16} color={palette.ink} />
            </PressableScale>
            <Text style={[styles.countValue, { color: palette.ink }]}>
              {filters.count}
            </Text>
            <PressableScale
              onPress={() => stepCount(1)}
              disabled={filters.count >= MAX_DRAW_COUNT}
              accessibilityRole="button"
              accessibilityLabel="Increase number of books"
              contentStyle={[
                styles.stepBtn,
                { opacity: filters.count >= MAX_DRAW_COUNT ? 0.35 : 1 },
              ]}
            >
              <Feather name="plus" size={16} color={palette.ink} />
            </PressableScale>
          </View>
        </View>

        {/* Book Type Segmented Control */}
        <View style={[styles.controlGroup, styles.typeGroup]}>
          <Text style={[styles.controlLabel, { color: palette.mutedInk }]}>Type</Text>
          <View
            style={[
              styles.segmentTrack,
              { backgroundColor: palette.linen, borderColor: palette.linenBorder },
            ]}
          >
            {BOOK_TYPE_OPTIONS.map((opt) => {
              const active = filters.bookType === opt.value;
              return (
                <PressableScale
                  key={opt.value}
                  onPress={() => {
                    hapticSelection();
                    onChangeFilters({ bookType: opt.value });
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={styles.segmentItem}
                  contentStyle={[
                    styles.segmentInner,
                    active && {
                      backgroundColor: palette.folio,
                      shadowColor: palette.cardShadow,
                      shadowOffset: { width: 0, height: 1 },
                      shadowOpacity: 1,
                      shadowRadius: 3,
                      elevation: 1,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.segmentText,
                      { color: active ? palette.ink : palette.mutedInk },
                      active && styles.segmentTextActive,
                    ]}
                  >
                    {opt.label}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
        </View>

        {/* More Filters button on wide */}
        {isWide ? (
          <View style={styles.controlGroup}>
            <Text style={[styles.controlLabel, { color: palette.mutedInk }]}>More</Text>
            <PressableScale
              onPress={onOpenFilterSheet}
              accessibilityRole="button"
              accessibilityLabel="Open advanced filters"
              contentStyle={[
                styles.moreButton,
                {
                  backgroundColor:
                    advancedChips.length > 0 ? palette.clothTint : palette.linen,
                  borderColor:
                    advancedChips.length > 0 ? palette.cloth : palette.linenBorder,
                },
              ]}
            >
              <Feather
                name="sliders"
                size={15}
                color={advancedChips.length > 0 ? palette.cloth : palette.ink}
              />
              <Text
                style={[
                  styles.moreLabel,
                  { color: advancedChips.length > 0 ? palette.cloth : palette.ink },
                ]}
              >
                Filters{advancedChips.length > 0 ? ` (${advancedChips.length})` : ''}
              </Text>
            </PressableScale>
          </View>
        ) : null}
      </View>

      {/* Length Chips + Primary Draw CTA */}
      <View style={[styles.secondRow, isWide && styles.secondRowWide]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.lengthScroll}
          style={styles.lengthWrap}
        >
          {LENGTH_OPTIONS.map((opt) => {
            const active = filters.length === opt.value;
            return (
              <PressableScale
                key={opt.value}
                onPress={() => {
                  hapticSelection();
                  onChangeFilters({ length: opt.value });
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                contentStyle={[
                  styles.lengthChip,
                  {
                    backgroundColor: active ? palette.clothTint : palette.linen,
                    borderColor: active ? palette.cloth : palette.linenBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.lengthLabel,
                    { color: active ? palette.cloth : palette.ink },
                  ]}
                >
                  {opt.label}
                </Text>
              </PressableScale>
            );
          })}
        </ScrollView>

        <PressableScale
          onPress={() => {
            hapticMedium();
            onDraw();
          }}
          disabled={isLoading}
          accessibilityRole="button"
          accessibilityLabel={`Draw ${formatCountLabel(filters.count, 'book', 'books')}`}
          style={isWide ? styles.drawButtonWideWrap : styles.drawButtonFullWrap}
          contentStyle={[
            styles.drawButton,
            { backgroundColor: palette.cloth },
          ]}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color={palette.onCloth} />
          ) : (
            <Feather name="shuffle" size={17} color={palette.onCloth} />
          )}
          <Text style={[styles.drawButtonText, { color: palette.onCloth }]}>
            {isLoading
              ? 'Drawing...'
              : `Draw ${formatCountLabel(filters.count, 'book', 'books')}`}
          </Text>
        </PressableScale>
      </View>

      {/* Active Advanced Filter Chips */}
      {advancedChips.length > 0 ? (
        <View style={styles.activeChipsRow}>
          {advancedChips.map((chip) => (
            <PressableScale
              key={chip.key}
              onPress={() => {
                hapticSelection();
                onChangeFilters({ [chip.key]: 'any' });
              }}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${chip.label} filter`}
              contentStyle={[
                styles.activeChip,
                {
                  backgroundColor: palette.clothTint,
                  borderColor: palette.cloth,
                },
              ]}
            >
              <Text style={[styles.activeChipText, { color: palette.cloth }]}>
                {chip.label}
              </Text>
              <Feather name="x" size={13} color={palette.cloth} />
            </PressableScale>
          ))}
        </View>
      ) : null}

      {/* Honest Offline / Shortfall Notices */}
      {offlineFallback ? (
        <View
          style={[
            styles.noticeBanner,
            { backgroundColor: palette.linen, borderColor: palette.linenBorder },
          ]}
        >
          <Feather name="wifi-off" size={15} color={palette.mutedInk} />
          <Text style={[styles.noticeText, { color: palette.mutedInk }]}>
            Open Library was unreachable. Showing picks from the offline catalog.
          </Text>
        </View>
      ) : null}

      {shortfallReason ? (
        <View
          style={[
            styles.noticeBanner,
            { backgroundColor: palette.folio, borderColor: palette.linenBorder },
          ]}
        >
          <View style={styles.noticeBody}>
            <Text style={[styles.noticeText, { color: palette.ink }]}>
              {shortfallReason}
            </Text>
          </View>
          {suggestedRelaxation ? (
            <PressableScale
              onPress={() => onApplyRelaxation(suggestedRelaxation.patch)}
              accessibilityRole="button"
              contentStyle={[
                styles.relaxButton,
                { backgroundColor: palette.clothTint, borderColor: palette.cloth },
              ]}
            >
              <Text style={[styles.relaxButtonText, { color: palette.cloth }]}>
                {suggestedRelaxation.label}
              </Text>
            </PressableScale>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  controlsRowWide: {
    gap: 14,
  },
  controlGroup: {
    gap: 5,
  },
  typeGroup: {
    flex: 1,
    minWidth: 0,
  },
  controlLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 11,
    borderWidth: 1,
    height: 44,
    paddingHorizontal: 2,
  },
  stepBtn: {
    width: 36,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countValue: {
    minWidth: 26,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  segmentTrack: {
    flexDirection: 'row',
    borderRadius: 11,
    borderWidth: 1,
    padding: 3,
    height: 44,
  },
  segmentItem: {
    flex: 1,
    minWidth: 0,
  },
  segmentInner: {
    flex: 1,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '500',
  },
  segmentTextActive: {
    fontWeight: '600',
  },
  moreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 11,
    borderWidth: 1,
  },
  moreLabel: {
    fontSize: 13,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  secondRow: {
    gap: 10,
  },
  secondRowWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  lengthWrap: {
    flexGrow: 0,
  },
  lengthScroll: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  lengthChip: {
    height: 38,
    paddingHorizontal: 13,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lengthLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  drawButtonFullWrap: {
    width: '100%',
  },
  drawButtonWideWrap: {
    minWidth: 196,
  },
  drawButton: {
    height: 48,
    borderRadius: 12,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  drawButtonText: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  activeChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  activeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  activeChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 11,
    borderWidth: 1,
  },
  noticeBody: {
    flex: 1,
    minWidth: 160,
  },
  noticeText: {
    fontSize: 13,
    lineHeight: 18,
  },
  relaxButton: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  relaxButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
