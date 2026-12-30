import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { BreakUiMode } from '../types/book';

const SEGMENTS: Array<{ value: BreakUiMode; label: string }> = [
  { value: 'live', label: 'Live' },
  { value: 'demo', label: 'Demo' },
  { value: 'worst', label: 'Worst case' },
  { value: 'empty', label: 'Empty' },
  { value: 'one', label: 'One' },
  { value: 'huge', label: 'Huge' },
];

interface BreakUiToggleProps {
  mode: BreakUiMode;
  bottomOffset: number;
  onSelect: (mode: BreakUiMode) => void;
}

// Dev-only stress-test switch per /break-ui Phase 3: plain neutral chrome, instant switch.
export function BreakUiToggle({ mode, bottomOffset, onSelect }: BreakUiToggleProps) {
  if (!__DEV__) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.overlay, { bottom: bottomOffset }]}
    >
      <View style={styles.track} accessibilityRole="tablist">
        {SEGMENTS.map((seg) => {
          const active = mode === seg.value;
          return (
            <Pressable
              key={seg.value}
              onPress={() => onSelect(seg.value)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[styles.pill, active && styles.pillActive]}
            >
              <Text style={[styles.label, active && styles.labelActive]}>
                {seg.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 8,
    right: 8,
    alignItems: 'center',
    zIndex: 100,
  },
  track: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    backgroundColor: '#E4E4E7',
    borderRadius: 999,
    padding: 3,
    gap: 2,
    borderWidth: 1,
    borderColor: '#D4D4D8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 5,
  },
  pill: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pillActive: {
    backgroundColor: '#FFFFFF',
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
    color: '#52525B',
  },
  labelActive: {
    color: '#18181B',
    fontWeight: '700',
  },
});
