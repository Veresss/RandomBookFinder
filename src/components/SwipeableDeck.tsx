import { Feather } from '@expo/vector-icons';
import { useCallback, useEffect } from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { ThemePalette } from '../hooks/useTheme';
import type { Book } from '../types/book';
import { hapticLight } from '../utils/haptics';
import { BookCard } from './BookCard';
import { PressableScale } from './PressableScale';

function project(velocity: number, decelerationRate = 0.998) {
  'worklet';
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

interface SwipeableDeckProps {
  books: Book[];
  activeIndex: number;
  palette: ThemePalette;
  serifFont?: string;
  savedIds: ReadonlySet<string>;
  rerollingId: string | null;
  onChangeIndex: (nextIndex: number) => void;
  onOpenDetail: (book: Book) => void;
  onToggleSave: (book: Book) => void;
  onReroll: (book: Book) => void;
  onSkip: (book: Book) => void;
  onShare: (book: Book) => void;
}

export function SwipeableDeck({
  books,
  activeIndex,
  palette,
  serifFont,
  savedIds,
  rerollingId,
  onChangeIndex,
  onOpenDetail,
  onToggleSave,
  onReroll,
  onSkip,
  onShare,
}: SwipeableDeckProps) {
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const translateX = useSharedValue(0);
  const startX = useSharedValue(0);

  const safeIndex = books.length > 0 ? activeIndex % books.length : 0;
  const currentBook = books[safeIndex];
  const nextBook = books.length > 1 ? books[(safeIndex + 1) % books.length] : null;
  const thirdBook = books.length > 2 ? books[(safeIndex + 2) % books.length] : null;

  const commitStep = useCallback(
    (delta: number) => {
      if (books.length <= 1) return;
      hapticLight();
      const next = (safeIndex + delta + books.length) % books.length;
      onChangeIndex(next);
    },
    [books.length, onChangeIndex, safeIndex],
  );

  // Reset card offset whenever the active card identity changes
  useEffect(() => {
    translateX.set(0);
  }, [currentBook?.id, safeIndex, translateX]);

  // Keyboard navigation on Web for full accessibility
  useEffect(() => {
    if (Platform.OS !== 'web' || books.length <= 1) return;
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowRight') {
        commitStep(1);
      } else if (e.key === 'ArrowLeft') {
        commitStep(-1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [books.length, commitStep]);

  const dismissDistance = Math.min(width * 0.9, 460);

  const panGesture = usePanGesture({
    enabled: books.length > 1,
    activeOffsetX: [-10, 10],
    failOffsetY: [-18, 18],
    onActivate: () => {
      startX.set(translateX.get());
    },
    onUpdate: (e) => {
      translateX.set(startX.get() + e.translationX);
    },
    onDeactivate: (e) => {
      const current = translateX.get();
      const projected = current + project(e.velocityX, 0.996);
      if (Math.abs(projected) > 130) {
        const direction = projected < 0 ? -1 : 1;
        const delta = direction < 0 ? 1 : -1;
        if (reduced) {
          translateX.set(0);
          scheduleOnRN(commitStep, delta);
        } else {
          translateX.set(
            withSpring(
              direction * dismissDistance,
              {
                duration: 300,
                dampingRatio: 1,
                velocity: e.velocityX,
                overshootClamping: true,
              },
              (finished) => {
                if (finished) {
                  scheduleOnRN(commitStep, delta);
                }
              },
            ),
          );
        }
      } else {
        translateX.set(
          withSpring(0, {
            duration: 320,
            dampingRatio: reduced ? 1 : 0.82,
            velocity: e.velocityX,
          }),
        );
      }
    },
  });

  const topCardStyle = useAnimatedStyle(() => {
    const x = translateX.get();
    const rotateDeg = reduced
      ? 0
      : interpolate(x, [-240, 0, 240], [-7, 0, 7], Extrapolation.CLAMP);
    return {
      transform: [{ translateX: x }, { rotate: `${rotateDeg}deg` }],
    };
  });

  const secondCardStyle = useAnimatedStyle(() => {
    const progress = interpolate(
      Math.abs(translateX.get()),
      [0, 180],
      [0, 1],
      Extrapolation.CLAMP,
    );
    const scale = reduced ? 1 : interpolate(progress, [0, 1], [0.955, 1]);
    const translateY = reduced ? 0 : interpolate(progress, [0, 1], [12, 0]);
    const opacity = interpolate(progress, [0, 1], [0.82, 1]);
    return {
      opacity,
      transform: [{ translateY }, { scale }],
    };
  });

  const thirdCardStyle = useAnimatedStyle(() => {
    const progress = interpolate(
      Math.abs(translateX.get()),
      [0, 180],
      [0, 1],
      Extrapolation.CLAMP,
    );
    const scale = reduced ? 1 : interpolate(progress, [0, 1], [0.91, 0.955]);
    const translateY = reduced ? 0 : interpolate(progress, [0, 1], [24, 12]);
    return {
      opacity: 0.52,
      transform: [{ translateY }, { scale }],
    };
  });

  if (!currentBook) return null;

  return (
    <View style={styles.wrapper}>
      <View style={styles.stackStage}>
        {thirdBook ? (
          <Animated.View pointerEvents="none" style={[styles.behindCard, thirdCardStyle]}>
            <BookCard
              book={thirdBook}
              palette={palette}
              serifFont={serifFont}
              isSaved={savedIds.has(thirdBook.id)}
              variant="deck"
              onOpenDetail={onOpenDetail}
              onToggleSave={onToggleSave}
              onShare={onShare}
            />
          </Animated.View>
        ) : null}

        {nextBook ? (
          <Animated.View pointerEvents="none" style={[styles.behindCard, secondCardStyle]}>
            <BookCard
              book={nextBook}
              palette={palette}
              serifFont={serifFont}
              isSaved={savedIds.has(nextBook.id)}
              variant="deck"
              onOpenDetail={onOpenDetail}
              onToggleSave={onToggleSave}
              onShare={onShare}
            />
          </Animated.View>
        ) : null}

        <GestureDetector gesture={panGesture}>
          <Animated.View style={[styles.frontCard, topCardStyle]}>
            <BookCard
              book={currentBook}
              palette={palette}
              serifFont={serifFont}
              isSaved={savedIds.has(currentBook.id)}
              isRerolling={rerollingId === currentBook.id}
              variant="deck"
              onOpenDetail={onOpenDetail}
              onToggleSave={onToggleSave}
              onReroll={onReroll}
              onSkip={onSkip}
              onShare={onShare}
            />
          </Animated.View>
        </GestureDetector>
      </View>

      <View style={styles.deckControls}>
        <PressableScale
          onPress={() => commitStep(-1)}
          disabled={books.length <= 1}
          accessibilityRole="button"
          accessibilityLabel="Previous book"
          contentStyle={[
            styles.navButton,
            {
              backgroundColor: palette.linen,
              opacity: books.length <= 1 ? 0.4 : 1,
            },
          ]}
        >
          <Feather name="chevron-left" size={18} color={palette.ink} />
        </PressableScale>

        <View style={styles.counterGroup}>
          <Text style={[styles.counterText, { color: palette.ink }]}>
            {safeIndex + 1} of {books.length}
          </Text>
          {books.length > 1 ? (
            <Text style={[styles.hintText, { color: palette.mutedInk }]}>
              Swipe card to browse stack
            </Text>
          ) : null}
        </View>

        <PressableScale
          onPress={() => commitStep(1)}
          disabled={books.length <= 1}
          accessibilityRole="button"
          accessibilityLabel="Next book"
          contentStyle={[
            styles.navButton,
            {
              backgroundColor: palette.linen,
              opacity: books.length <= 1 ? 0.4 : 1,
            },
          ]}
        >
          <Feather name="chevron-right" size={18} color={palette.ink} />
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    gap: 24,
  },
  stackStage: {
    position: 'relative',
    paddingBottom: 24,
  },
  behindCard: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  frontCard: {
    zIndex: 5,
  },
  deckControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  navButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterGroup: {
    alignItems: 'center',
    gap: 2,
  },
  counterText: {
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  hintText: {
    fontSize: 12,
  },
});
