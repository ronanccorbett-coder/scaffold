import * as Haptics from 'expo-haptics';
import { CheckSquareIcon, SquareIcon } from 'phosphor-react-native';
import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { useTheme } from '@/design/theme';
import { border, iconSize, minTapTarget, motion, radius, space } from '@/design/tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * A chunky answer tile. It squashes a little when pressed and pops when picked
 * (no movement under Reduce Motion). Selected shows a thicker orange border AND
 * bold text, plus a ticked box for "select all", so it's never colour alone.
 */
export function Choice({
  label,
  selected = false,
  disabled = false,
  onPress,
  badge,
  big = false,
  checkbox = false,
}: {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  onPress: () => void;
  /** A number shown on matched pairs / placed steps. */
  badge?: number | null;
  big?: boolean;
  /** Show a tick box (for "select all that apply"). */
  checkbox?: boolean;
}) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  useEffect(() => {
    if (selected && !reduceMotion) {
      scale.value = withSequence(withSpring(1.04, motion.spring), withSpring(1, motion.spring));
    }
  }, [selected, reduceMotion, scale]);

  return (
    <AnimatedPressable
      accessibilityRole={checkbox ? 'checkbox' : 'button'}
      accessibilityLabel={badge ? `${badge}, ${label}` : label}
      accessibilityState={checkbox ? { checked: selected, disabled } : { selected, disabled }}
      disabled={disabled}
      onPressIn={() => {
        if (!reduceMotion) scale.value = withSpring(0.96, motion.spring);
      }}
      onPressOut={() => {
        if (!reduceMotion) scale.value = withSpring(1, motion.spring);
      }}
      onPress={() => {
        // A light tick you can feel. Optional: never let a missing buzz break a tap.
        try {
          void Haptics.selectionAsync().catch(() => undefined);
        } catch {
          /* no haptics on this device */
        }
        onPress();
      }}
      style={[
        styles.choice,
        big && styles.big,
        {
          backgroundColor: colors.secondary,
          borderColor: selected ? colors.primary : colors.border,
          borderWidth: selected ? border.width + 1 : border.width,
        },
        animated,
      ]}
    >
      {checkbox ? (
        selected ? (
          <CheckSquareIcon weight="fill" size={iconSize.sm} color={colors.text} />
        ) : (
          <SquareIcon weight="bold" size={iconSize.sm} color={colors.text} />
        )
      ) : null}
      {badge ? <Badge n={badge} /> : null}
      <AppText
        variant={big ? 'title' : 'body'}
        weight={selected || big ? 'headline' : 'body'}
        color="onSecondary"
        style={styles.label}
        align={big ? 'center' : 'left'}
      >
        {label}
      </AppText>
    </AnimatedPressable>
  );
}

export function Badge({ n }: { n: number }): ReactNode {
  const { colors } = useTheme();
  return (
    <View style={[styles.badge, { backgroundColor: colors.primary }]}>
      <AppText weight="headline" color="onPrimary" align="center">
        {n}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  choice: {
    minHeight: minTapTarget,
    borderRadius: radius.md,
    borderBottomWidth: border.bottomWidth,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  big: { flex: 1, minHeight: minTapTarget * 2, justifyContent: 'center' },
  label: { flexShrink: 1 },
  badge: { minWidth: 32, borderRadius: radius.pill, paddingHorizontal: space.xs },
});
