import { WarningCircleIcon } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/design/theme';
import { iconSize, radius, space } from '@/design/tokens';

import { AppText } from './AppText';

/** Inline error: icon + text, never colour alone. Announced to screen readers. */
export function ErrorNote({ message }: { message: string }) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityLiveRegion="assertive"
      accessibilityRole="alert"
      style={[styles.note, { backgroundColor: colors.incorrectSurface }]}
    >
      <WarningCircleIcon weight="fill" size={iconSize.md} color={colors.incorrectText} />
      <AppText style={styles.text}>{message}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.md,
    borderRadius: radius.md,
  },
  text: { flex: 1 },
});
