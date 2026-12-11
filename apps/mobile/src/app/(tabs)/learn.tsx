/**
 * Learn (Home, prompt §5): XP in the top bar, the streak as the hero, then the path.
 *
 * The streak and XP are real: they come from the server (get_my_progress) and are
 * 0 until lessons exist. The path shows the "No lessons yet" empty state because no
 * content is published; the content system (phase 3) and lesson player (phase 4)
 * will fill it with modules and lesson nodes.
 */
import { router } from 'expo-router';
import { GearSixIcon, LightningIcon, SnowflakeIcon } from 'phosphor-react-native';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppConfig } from '@/api/config';
import { useProgress, type Progress } from '@/api/progress';
import { toFriendlyMessage } from '@/auth/errors';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { PlaceholderTile } from '@/components/PlaceholderTile';
import { StatusScreen } from '@/components/StatusScreen';
import { useTheme } from '@/design/theme';
import { border, iconSize, minTapTarget, radius, space } from '@/design/tokens';

export default function Learn() {
  const { colors } = useTheme();
  const { shopEnabled } = useAppConfig();
  const progress = useProgress();

  if (progress.isPending) return <StatusScreen kind="loading" />;
  if (progress.isError) {
    return (
      <StatusScreen
        kind="error"
        message={toFriendlyMessage(
          progress.error,
          "We couldn't load your streak. Give it another go.",
        )}
        onRetry={() => void progress.refetch()}
      />
    );
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.base }]}>
      <View style={styles.topBar}>
        <AppText variant="title" accessibilityRole="header">
          Learn
        </AppText>
        <View style={styles.topBarRight}>
          <View
            accessible
            accessibilityLabel={`${progress.data.xpTotal} XP`}
            style={[styles.chip, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <LightningIcon weight="fill" size={iconSize.sm} color={colors.text} />
            <AppText weight="headline">{progress.data.xpTotal} XP</AppText>
          </View>
          {shopEnabled ? null : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Settings and account"
              onPress={() => router.push('/account')}
              style={styles.iconButton}
            >
              <GearSixIcon weight="bold" size={iconSize.md} color={colors.text} />
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <StreakHero progress={progress.data} />

        <AppText variant="title" accessibilityRole="header">
          Your path
        </AppText>
        <Card>
          <AppText weight="headline">No lessons yet</AppText>
          <AppText color="textMuted">
            The first module is being written and checked. It will show up here as soon as it&apos;s
            ready.
          </AppText>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

function streakMessage(p: Progress): string {
  if (p.doneToday) return 'Done for today. Sweet as.';
  if (p.currentStreak > 0) return 'Do a lesson today to keep it going.';
  return 'Your streak starts with your first lesson.';
}

function StreakHero({ progress }: { progress: Progress }) {
  const { colors } = useTheme();
  const days = progress.currentStreak === 1 ? 'day' : 'days';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Streak: ${progress.currentStreak} ${days}. ${streakMessage(progress)}`}
      accessibilityHint="Opens your streak details"
      onPress={() => router.push('/streak')}
    >
      <Card style={styles.hero}>
        <PlaceholderTile name="Streak flame" size={96} />
        <View style={styles.heroText}>
          <AppText variant="hero">{progress.currentStreak}</AppText>
          <AppText weight="headline">{`${days} streak`}</AppText>
          <AppText color="textMuted">{streakMessage(progress)}</AppText>
        </View>
      </Card>
      <View style={styles.freezes}>
        <SnowflakeIcon weight="bold" size={iconSize.sm} color={colors.text} />
        <AppText color="textMuted">
          {progress.freezesHeld === 0
            ? 'No streak freezes'
            : `${progress.freezesHeld} streak ${progress.freezesHeld === 1 ? 'freeze' : 'freezes'}`}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  topBarRight: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.pill,
    borderWidth: border.width,
  },
  iconButton: {
    minWidth: minTapTarget,
    minHeight: minTapTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { padding: space.lg, gap: space.md },
  hero: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  heroText: { flex: 1 },
  freezes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingTop: space.sm,
    paddingHorizontal: space.sm,
  },
});
