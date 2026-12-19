/**
 * Plays one lesson (prompt §4.4–4.5): progress bar and close button on top,
 * one exercise per screen, wrong answers repeated once at the end (shared
 * rules in @scaffold/content-schema), then the lesson-complete screen.
 *
 * Not built yet, and not pretended: saving the completion for XP and streaks
 * (phase 5) and "Report a problem" (prompt §14). The complete screen says so.
 */
import {
  advance,
  currentStep,
  isFinished,
  lessonResult,
  progress,
  recordAnswer,
  startLesson,
  type Lesson,
  type LessonRun,
} from '@scaffold/content-schema';
import { XIcon } from 'phosphor-react-native';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { PressButton } from '@/components/PressButton';
import { useTheme } from '@/design/theme';
import { iconSize, minTapTarget, radius, space } from '@/design/tokens';

import { ExerciseView } from './ExerciseView';

export function LessonPlayer({ lesson, onExit }: { lesson: Lesson; onExit: () => void }) {
  const { colors } = useTheme();
  const [run, setRun] = useState<LessonRun>(() => startLesson(lesson));
  const step = currentStep(run);
  const done = isFinished(run) || !step;
  const pct = Math.round(progress(run) * 100);

  function close() {
    if (done) return onExit();
    Alert.alert('Leave this lesson?', "Progress in this lesson won't be saved.", [
      { text: 'Stay', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: onExit },
    ]);
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.base }]}>
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close lesson"
          onPress={close}
          style={styles.close}
        >
          <XIcon weight="bold" size={iconSize.md} color={colors.text} />
        </Pressable>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Lesson progress"
          accessibilityValue={{ min: 0, max: 100, now: pct }}
          style={[styles.track, { backgroundColor: colors.disabled }]}
        >
          <View style={[styles.fill, { width: `${pct}%`, backgroundColor: colors.primary }]} />
        </View>
      </View>

      {done ? (
        <Complete run={run} onContinue={onExit} />
      ) : (
        <ExerciseView
          key={run.index}
          exercise={step.exercise}
          isRetry={step.isRetry}
          onContinue={(correct) =>
            setRun((r) => advance(correct === null ? r : recordAnswer(r, correct)))
          }
        />
      )}
    </SafeAreaView>
  );
}

function Complete({ run, onContinue }: { run: LessonRun; onContinue: () => void }) {
  const result = lessonResult(run);
  return (
    <View style={styles.complete}>
      <View style={styles.completeBody}>
        <AppText variant="display" align="center" accessibilityRole="header">
          Lesson complete
        </AppText>
        <AppText variant="hero" align="center">{`${result.accuracy}%`}</AppText>
        <AppText variant="bodyLarge" align="center">
          {result.scored === 0
            ? 'Nice work.'
            : `${result.rightFirstTime} of ${result.scored} right first time${result.perfect ? '. Perfect!' : '.'}`}
        </AppText>
        <AppText color="textMuted" align="center">
          XP and streaks for lessons are coming in the next update, so this one isn&apos;t counted
          yet.
        </AppText>
      </View>
      <PressButton label="Continue" onPress={onContinue} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md },
  close: {
    minWidth: minTapTarget,
    minHeight: minTapTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: { flex: 1, height: 16, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%' },
  complete: { flex: 1, padding: space.lg, justifyContent: 'space-between' },
  completeBody: { flex: 1, justifyContent: 'center', gap: space.md },
});
