import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/design/theme';
import { space } from '@/design/tokens';

type ScreenProps = {
  children: ReactNode;
  /** Pinned to the bottom: the screen's main action (prompt §2: full-width at the bottom). */
  footer?: ReactNode;
};

export function Screen({ children, footer }: ScreenProps) {
  const { colors } = useTheme();
  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.base }]}>
      <View style={styles.body}>{children}</View>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { flex: 1, paddingHorizontal: space.lg },
  footer: { paddingHorizontal: space.lg, paddingBottom: space.md, gap: space.md },
});
