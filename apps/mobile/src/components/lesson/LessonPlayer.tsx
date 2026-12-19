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
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { PressButton } from '@/components/PressButton';
import { useTheme } from '@/design/theme';
import { iconSize, minTapTarget, motion, radius, space } from '@/design/tokens';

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
          <ProgressFill pct={pct} />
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

/** The progress bar's fill glides to its new width (instant under Reduce Motion). */
function ProgressFill({ pct }: { pct: number }) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const width = useSharedValue(pct);
  useEffect(() => {
    width.value = reduceMotion
      ? pct
      : withTiming(pct, { duration: motion.normal, easing: Easing.out(Easing.cubic) });
  }, [pct, reduceMotion, width]);
  const style = useAnimatedStyle(() => ({ width: `${width.value}%` }));
  return <Animated.View style={[styles.fill, { backgroundColor: colors.primary }, style]} />;
}

/** Counts up to `target` over about half a second. Shows the final number at once under Reduce Motion. */
function useCountUp(target: number): number {
  const reduceMotion = useReducedMotion();
  const [value, setValue] = useState(reduceMotion ? target : 0);
  useEffect(() => {
    if (reduceMotion || target === 0) return setValue(target);
    const steps = 15;
    let i = 0;
    const timer = setInterval(() => {
      i += 1;
      setValue(Math.round((target * i) / steps));
      if (i >= steps) clearInterval(timer);
    }, 33);
    return () => clearInterval(timer);
  }, [target, reduceMotion]);
  return value;
}

function Complete({ run, onContinue }: { run: LessonRun; onContinue: () => void }) {
  const result = lessonResult(run);
  const reduceMotion = useReducedMotion();
  const shown = useCountUp(result.accuracy);
  return (
    <Animated.View style={styles.complete} entering={FadeIn.duration(motion.normal)}>
      <View style={styles.completeBody}>
        <Animated.View
          entering={
            reduceMotion
              ? undefined
              : FadeInDown.duration(motion.normal).easing(Easing.out(Easing.cubic))
          }
        >
          <AppText variant="display" align="center" accessibilityRole="header">
            Lesson complete
          </AppText>
        </Animated.View>
        <AppText
          variant="hero"
          align="center"
          accessibilityLabel={`${result.accuracy}% accuracy`}
        >{`${shown}%`}</AppText>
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
    </Animated.View>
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
