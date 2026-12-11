/**
 * Shop (addendum F): where Bolts are spent. Only reachable when `shop_enabled` is on.
 * Chests, Bolts and shop items are built in phase 5b. Until then this screen says
 * so plainly rather than showing items that can't be bought.
 */
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { useTheme } from '@/design/theme';
import { space } from '@/design/tokens';

export default function Shop() {
  const { colors } = useTheme();
  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.base }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <AppText variant="title" accessibilityRole="header">
          Shop
        </AppText>
        <Card>
          <AppText weight="headline">The shop isn&apos;t open yet</AppText>
          <AppText color="textMuted">
            Soon you&apos;ll win Bolts from chests you earn by learning, and spend them here on
            streak freezes and gear for your ute.
          </AppText>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { padding: space.lg, gap: space.md },
});
