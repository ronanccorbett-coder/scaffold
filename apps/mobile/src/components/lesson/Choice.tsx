import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { useTheme } from '@/design/theme';
import { border, minTapTarget, radius, space } from '@/design/tokens';

/** A chunky answer tile. Selected shows a thicker orange border AND bold text (never colour alone). */
export function Choice({
  label,
  selected = false,
  disabled = false,
  onPress,
  badge,
  big = false,
}: {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  onPress: () => void;
  /** A number shown on matched pairs / placed steps. */
  badge?: number | null;
  big?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={badge ? `${badge}, ${label}` : label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.choice,
        big && styles.big,
        {
          backgroundColor: colors.secondary,
          borderColor: selected ? colors.primary : colors.border,
          borderWidth: selected ? border.width + 1 : border.width,
        },
      ]}
    >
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
    </Pressable>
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
