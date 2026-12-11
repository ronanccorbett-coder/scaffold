/**
 * Me (addendum F.9): Your Ute collection on top, then a row that opens Account.
 * Only reachable when `shop_enabled` is on. The ute collection fills up once the
 * shop exists (phase 5b); until then it says so.
 */
import { router } from 'expo-router';
import { CaretRightIcon, GearSixIcon } from 'phosphor-react-native';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useProfile } from '@/api/profile';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { PlaceholderTile } from '@/components/PlaceholderTile';
import { useTheme } from '@/design/theme';
import { border, iconSize, minTapTarget, radius, space } from '@/design/tokens';

export default function Me() {
  const { colors } = useTheme();
  const { data: profile } = useProfile();

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.base }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <AppText variant="title" accessibilityRole="header">
          {profile?.first_name ?? 'Me'}
        </AppText>

        <AppText weight="headline">Your Ute</AppText>
        <Card style={styles.ute}>
          <PlaceholderTile name="Ute" size={96} />
          <AppText color="textMuted" style={styles.uteText}>
            Your ute&apos;s empty for now. Gear from the shop will show up here once it opens.
          </AppText>
        </Card>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Settings and account"
          onPress={() => router.push('/account')}
          style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <GearSixIcon weight="bold" size={iconSize.md} color={colors.text} />
          <AppText weight="headline" style={styles.rowLabel}>
            Settings and account
          </AppText>
          <CaretRightIcon weight="bold" size={iconSize.sm} color={colors.textMuted} />
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { padding: space.lg, gap: space.md },
  ute: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  uteText: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: minTapTarget,
    paddingHorizontal: space.md,
    borderRadius: radius.lg,
    borderWidth: border.width,
    borderBottomWidth: border.bottomWidth,
  },
  rowLabel: { flex: 1 },
});
