import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

interface PressableScaleProps extends Omit<PressableProps, 'style' | 'children'> {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  pressedScale?: number;
}

export function PressableScale({
  children,
  style,
  contentStyle,
  pressedScale = 0.97,
  disabled,
  onPressIn,
  onPressOut,
  hitSlop = 6,
  pressRetentionOffset = 16,
  ...rest
}: PressableScaleProps) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      hitSlop={hitSlop}
      pressRetentionOffset={pressRetentionOffset}
      style={style}
      onPressIn={(event) => {
        if (!reduced && !disabled) {
          scale.set(withTiming(pressedScale, { duration: 110, easing: EASE_OUT }));
        }
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        if (!reduced) {
          scale.set(withTiming(1, { duration: 140, easing: EASE_OUT }));
        }
        onPressOut?.(event);
      }}
    >
      <Animated.View style={[contentStyle, animatedStyle]}>{children}</Animated.View>
    </Pressable>
  );
}
