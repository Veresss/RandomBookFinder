import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  AUDIENCE_OPTIONS,
  ERA_OPTIONS,
  GENRE_OPTIONS,
  LANGUAGE_OPTIONS,
} from '../data/filters';
import type { ThemePalette } from '../hooks/useTheme';
import type { FilterState } from '../types/book';
import { hapticSelection } from '../utils/haptics';
import { DraggableSheet } from './DraggableSheet';
import { PressableScale } from './PressableScale';

interface FilterSheetProps {
  visible: boolean;
  filters: FilterState;
  palette: ThemePalette;
  serifFont?: string;
  onChangeFilters: (patch: Partial<FilterState>) => void;
  onResetAdvanced: () => void;
  onApplyAndDraw: () => void;
  onClose: () => void;
}

export function FilterSheet({
  visible,
  filters,
  palette,
  serifFont,
  onChangeFilters,
  onResetAdvanced,
  onApplyAndDraw,
  onClose,
}: FilterSheetProps) {
  const visibleGenres =
    filters.bookType === 'all'
      ? GENRE_OPTIONS
      : GENRE_OPTIONS.filter((g) => g.group === filters.bookType);

  return (
    <DraggableSheet
      visible={visible}
      title="More filters"
      palette={palette}
      serifFont={serifFont}
      onClose={onClose}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Genre */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: palette.ink }]}>Genre</Text>
          <View style={styles.chipWrap}>
            <PressableScale
              onPress={() => {
                hapticSelection();
                onChangeFilters({ genre: 'any' });
              }}
              contentStyle={[
                styles.chip,
                {
                  backgroundColor:
                    filters.genre === 'any' ? palette.clothTint : palette.linen,
                  borderColor:
                    filters.genre === 'any' ? palette.cloth : palette.linenBorder,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: filters.genre === 'any' ? palette.cloth : palette.ink },
                ]}
              >
                Any genre
              </Text>
            </PressableScale>

            {visibleGenres.map((genre) => {
              const active = filters.genre === genre.value;
              return (
                <PressableScale
                  key={genre.value}
                  onPress={() => {
                    hapticSelection();
                    onChangeFilters({ genre: active ? 'any' : genre.value });
                  }}
                  contentStyle={[
                    styles.chip,
                    {
                      backgroundColor: active ? palette.clothTint : palette.linen,
                      borderColor: active ? palette.cloth : palette.linenBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? palette.cloth : palette.ink },
                    ]}
                  >
                    {genre.label}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
        </View>

        {/* Era */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: palette.ink }]}>
            Publication era
          </Text>
          <View style={styles.chipWrap}>
            {ERA_OPTIONS.map((era) => {
              const active = filters.era === era.value;
              return (
                <PressableScale
                  key={era.value}
                  onPress={() => {
                    hapticSelection();
                    onChangeFilters({ era: era.value });
                  }}
                  contentStyle={[
                    styles.chip,
                    {
                      backgroundColor: active ? palette.clothTint : palette.linen,
                      borderColor: active ? palette.cloth : palette.linenBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? palette.cloth : palette.ink },
                    ]}
                  >
                    {era.label}
                  </Text>
                  {era.value !== 'any' ? (
                    <Text
                      style={[
                        styles.chipSubtext,
                        { color: active ? palette.cloth : palette.mutedInk },
                      ]}
                    >
                      {era.detail}
                    </Text>
                  ) : null}
                </PressableScale>
              );
            })}
          </View>
        </View>

        {/* Language */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: palette.ink }]}>Language</Text>
          <View style={styles.chipWrap}>
            {LANGUAGE_OPTIONS.map((lang) => {
              const active = filters.language === lang.value;
              return (
                <PressableScale
                  key={lang.value}
                  onPress={() => {
                    hapticSelection();
                    onChangeFilters({ language: lang.value });
                  }}
                  contentStyle={[
                    styles.chip,
                    {
                      backgroundColor: active ? palette.clothTint : palette.linen,
                      borderColor: active ? palette.cloth : palette.linenBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? palette.cloth : palette.ink },
                    ]}
                  >
                    {lang.label}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
        </View>

        {/* Audience */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: palette.ink }]}>Audience</Text>
          <View style={styles.chipWrap}>
            {AUDIENCE_OPTIONS.map((aud) => {
              const active = filters.audience === aud.value;
              return (
                <PressableScale
                  key={aud.value}
                  onPress={() => {
                    hapticSelection();
                    onChangeFilters({ audience: aud.value });
                  }}
                  contentStyle={[
                    styles.chip,
                    {
                      backgroundColor: active ? palette.clothTint : palette.linen,
                      borderColor: active ? palette.cloth : palette.linenBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? palette.cloth : palette.ink },
                    ]}
                  >
                    {aud.label}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <View style={[styles.footer, { borderTopColor: palette.linen }]}>
        <PressableScale
          onPress={() => {
            hapticSelection();
            onResetAdvanced();
          }}
          accessibilityRole="button"
          contentStyle={[styles.secondaryBtn, { backgroundColor: palette.linen }]}
        >
          <Text style={[styles.secondaryBtnText, { color: palette.ink }]}>
            Clear filters
          </Text>
        </PressableScale>

        <PressableScale
          onPress={onApplyAndDraw}
          accessibilityRole="button"
          style={styles.applyWrap}
          contentStyle={[styles.applyBtn, { backgroundColor: palette.cloth }]}
        >
          <Text style={[styles.applyBtnText, { color: palette.onCloth }]}>
            Apply and draw
          </Text>
        </PressableScale>
      </View>
    </DraggableSheet>
  );
}

const styles = StyleSheet.create({
  scroll: {
    maxHeight: 460,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 20,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  chipSubtext: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  secondaryBtn: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  applyWrap: {
    flex: 1,
  },
  applyBtn: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
