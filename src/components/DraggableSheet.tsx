import { Feather } from '@expo/vector-icons';
import { type ReactNode, useEffect } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import type { ThemePalette } from '../hooks/useTheme';
import { hapticLight } from '../utils/haptics';
import { PressableScale } from './PressableScale';

function project(velocity: number, decelerationRate = 0.998) {
  'worklet';
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

function rubberband(overshoot: number, dimension: number, constant = 0.55) {
  'worklet';
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

interface DraggableSheetProps {
  visible: boolean;
  title: string;
  palette: ThemePalette;
  serifFont?: string;
  onClose: () => void;
  children: ReactNode;
}

export function DraggableSheet({
  visible,
  title,
  palette,
  serifFont,
  onClose,
  children,
}: DraggableSheetProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const isWide = width >= 768;
  const sheetHeight = Math.min(height * 0.86, 680);

  const translateY = useSharedValue(sheetHeight);
  const contextY = useSharedValue(0);

  useEffect(() => {
    if (!visible) return;
    if (reduced || isWide) {
      translateY.set(0);
    } else {
      translateY.set(sheetHeight);
      translateY.set(
        withSpring(0, {
          duration: 320,
          dampingRatio: 1,
        }),
      );
    }
  }, [isWide, reduced, sheetHeight, translateY, visible]);

  // Escape key closes modal cleanly on Web
  useEffect(() => {
    if (!visible || Platform.OS !== 'web') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, visible]);

  const pan = usePanGesture({
    enabled: !isWide,
    activeOffsetY: [-10, 10],
    onActivate: () => {
      contextY.set(translateY.get());
    },
    onUpdate: (e) => {
      const next = contextY.get() + e.translationY;
      translateY.set(next >= 0 ? next : rubberband(next, sheetHeight));
    },
    onDeactivate: (e) => {
      const projected = translateY.get() + project(e.velocityY);
      if (projected > sheetHeight * 0.35) {
        if (reduced) {
          translateY.set(sheetHeight);
          scheduleOnRN(onClose);
        } else {
          translateY.set(
            withSpring(
              sheetHeight,
              {
                duration: 280,
                dampingRatio: 1,
                velocity: e.velocityY,
                overshootClamping: true,
              },
              (finished) => {
                if (finished) scheduleOnRN(onClose);
              },
            ),
          );
        }
      } else {
        translateY.set(
          withSpring(0, {
            duration: 300,
            dampingRatio: reduced ? 1 : 0.85,
            velocity: e.velocityY,
          }),
        );
        scheduleOnRN(hapticLight);
      }
    },
  });

  const sheetAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }],
  }));

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: isWide
      ? 1
      : interpolate(translateY.get(), [0, sheetHeight], [1, 0], Extrapolation.CLAMP),
  }));

  const handleCloseButton = () => {
    if (reduced || isWide) {
      onClose();
      return;
    }
    translateY.set(
      withTiming(sheetHeight, { duration: 220 }, (finished) => {
        if (finished) scheduleOnRN(onClose);
      }),
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType={isWide || reduced ? 'fade' : 'none'}
      statusBarTranslucent
      onRequestClose={handleCloseButton}
    >
      <View style={[styles.root, isWide ? styles.rootCentered : styles.rootBottom]}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: palette.scrim },
            backdropAnimatedStyle,
          ]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={handleCloseButton}
            accessibilityLabel="Close dialog"
          />
        </Animated.View>

        <Animated.View
          style={[
            styles.sheet,
            isWide ? styles.dialogBox : styles.bottomSheetBox,
            {
              backgroundColor: palette.folio,
              borderColor: palette.linenBorder,
              maxHeight: sheetHeight,
              paddingBottom: isWide ? 20 : Math.max(insets.bottom, 16),
            },
            !isWide && sheetAnimatedStyle,
          ]}
        >
          <GestureDetector gesture={pan}>
            <View style={styles.dragHeader}>
              {!isWide ? (
                <View style={[styles.grabber, { backgroundColor: palette.linenBorder }]} />
              ) : null}
              <View style={styles.headerRow}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.title,
                    { color: palette.ink, fontFamily: serifFont },
                  ]}
                >
                  {title}
                </Text>
                <PressableScale
                  onPress={handleCloseButton}
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  contentStyle={[styles.closeButton, { backgroundColor: palette.linen }]}
                >
                  <Feather name="x" size={18} color={palette.ink} />
                </PressableScale>
              </View>
            </View>
          </GestureDetector>

          <View style={styles.body}>{children}</View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  rootBottom: {
    justifyContent: 'flex-end',
  },
  rootCentered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  sheet: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  bottomSheetBox: {
    width: '100%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderBottomWidth: 0,
  },
  dialogBox: {
    width: '100%',
    maxWidth: 560,
    borderRadius: 18,
  },
  dragHeader: {
    paddingTop: 10,
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 10,
  },
  grabber: {
    width: 38,
    height: 4,
    borderRadius: 999,
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    flex: 1,
    minWidth: 0,
    fontSize: 22,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flexShrink: 1,
  },
});
