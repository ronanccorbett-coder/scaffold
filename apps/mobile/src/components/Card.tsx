import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';

import { useTheme } from '@/design/theme';
import { border, radius, space } from '@/design/tokens';
import type { Palette } from '@/design/tokens';

type CardProps = {
  children: ReactNode;
  background?: keyof Palette;
  style?: ViewStyle;
};

/** Chunky card: 2 pt border with a thicker bottom edge (addendum D.1). */
export function Card({ children, background = 'surface', style }: CardProps) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors[background], borderColor: colors.border },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: border.width,
    borderBottomWidth: border.bottomWidth,
    padding: space.md,
    gap: space.sm,
  },
});
