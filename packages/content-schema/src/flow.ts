/**
 * How a lesson runs (prompt §4.4), shared by the app's player and the admin
 * panel's "Play lesson": exercises in order, and each scored exercise answered
 * wrong is repeated once at the end. Pure functions, so they're easy to test.
 */
import type { Exercise, Lesson } from './schema';
import { SCORED_TYPES } from './schema';

export type LessonStep = { exercise: Exercise; isRetry: boolean };

export type LessonRun = {
  steps: LessonStep[];
  /** Which step is on screen, counting from 0. Equals steps.length when finished. */
  index: number;
  /** First-try result for each scored exercise, by exercise ID. */
  firstTry: Record<string, boolean>;
};

export function isScored(exercise: Exercise): boolean {
  return SCORED_TYPES.includes(exercise.type);
}

export function startLesson(lesson: Lesson): LessonRun {
  // MVP: every lesson plays all its exercises in order ("fixed"). The editor
  // doesn't offer "sample" yet, so it never reaches here.
  return {
    steps: lesson.exercises.map((exercise) => ({ exercise, isRetry: false })),
    index: 0,
    firstTry: {},
  };
}

export function currentStep(run: LessonRun): LessonStep | null {
  return run.steps[run.index] ?? null;
}

/** Records the answer to the current scored step. A first-try miss is queued again at the end. */
export function recordAnswer(run: LessonRun, correct: boolean): LessonRun {
  const step = currentStep(run);
  if (!step || !isScored(step.exercise)) return run;
  if (step.isRetry) return run; // retries don't change accuracy and aren't repeated again
  const firstTry = { ...run.firstTry, [step.exercise.id]: correct };
  const steps = correct ? run.steps : [...run.steps, { exercise: step.exercise, isRetry: true }];
  return { ...run, steps, firstTry };
}

/** Moves to the next step (after Continue). */
export function advance(run: LessonRun): LessonRun {
  return { ...run, index: Math.min(run.index + 1, run.steps.length) };
}

export function isFinished(run: LessonRun): boolean {
  return run.index >= run.steps.length;
}

/** Share of the progress bar that's done, 0 to 1. Grows to include retries. */
export function progress(run: LessonRun): number {
  return run.steps.length === 0 ? 1 : run.index / run.steps.length;
}

export type LessonResult = {
  scored: number;
  rightFirstTime: number;
  /** 0 to 100, rounded. A lesson with nothing scored counts as 100. */
  accuracy: number;
  perfect: boolean;
};

export function lessonResult(run: LessonRun): LessonResult {
  const results = Object.values(run.firstTry);
  const scored = results.length;
  const rightFirstTime = results.filter(Boolean).length;
  const accuracy = scored === 0 ? 100 : Math.round((rightFirstTime / scored) * 100);
  return { scored, rightFirstTime, accuracy, perfect: rightFirstTime === scored };
}
