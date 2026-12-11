/**
 * Streak details (prompt §5.1): current, longest, freezes, and how streaks work.
 * Opens as a sheet from the streak on Learn. Numbers come from the server.
 */
import { router } from 'expo-router';
import { XIcon } from 'phosphor-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useProgress } from '@/api/progress';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { useTheme } from '@/design/theme';
import { iconSize, minTapTarget, space } from '@/design/tokens';

export default function StreakDetails() {
  const { colors } = useTheme();
  const { data } = useProgress();

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.base }]}>
      <View style={styles.header}>
        <AppText variant="title" accessibilityRole="header">
          Your streak
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={() => router.back()}
          style={styles.close}
        >
          <XIcon weight="bold" size={iconSize.md} color={colors.text} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Stat label="Current streak" value={data ? days(data.currentStreak) : '…'} />
        <Stat label="Longest streak" value={data ? days(data.longestStreak) : '…'} />
        <Stat label="Streak freezes" value={data ? `${data.freezesHeld} of 2` : '…'} />

        <AppText weight="headline">How streaks work</AppText>
        <AppText>Do at least one lesson a day to grow your streak.</AppText>
        <AppText>Miss a day and it goes back to 0, unless a streak freeze covers it.</AppText>
      </ScrollView>
    </SafeAreaView>
  );
}

function days(n: number): string {
  return `${n} ${n === 1 ? 'day' : 'days'}`;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <AppText color="textMuted">{label}</AppText>
      <AppText variant="title">{value}</AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: space.lg,
    paddingRight: space.sm,
    paddingTop: space.md,
  },
  close: {
    minWidth: minTapTarget,
    minHeight: minTapTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { padding: space.lg, gap: space.md },
});
