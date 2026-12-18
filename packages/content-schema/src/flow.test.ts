import fixture from '../../../tests/fixtures/content/valid-unit.json';

import {
  advance,
  currentStep,
  isFinished,
  lessonResult,
  progress,
  recordAnswer,
  startLesson,
  type LessonRun,
} from './flow';
import { validateUnit } from './validate';

const lesson = validateUnit(fixture).unit!.lessons[0]!;
// Fixture order: info_card, multiple_choice, true_false, number_input, match_pairs, order_steps, calculator
const SCORED = 5;

/** Plays the lesson, answering scored steps with `answers` in order (true = right). */
function play(answers: boolean[]): LessonRun {
  let run = startLesson(lesson);
  const queue = [...answers];
  while (!isFinished(run)) {
    const step = currentStep(run)!;
    if (['info_card', 'calculator'].includes(step.exercise.type)) {
      run = advance(run);
      continue;
    }
    run = advance(recordAnswer(run, queue.shift() ?? true));
  }
  return run;
}

it('plays every exercise in order', () => {
  const run = startLesson(lesson);
  expect(run.steps.map((s) => s.exercise.id)).toEqual(lesson.exercises.map((e) => e.id));
  expect(progress(run)).toBe(0);
});

it('all right first time: no repeats, perfect, 100%', () => {
  const run = play(Array(SCORED).fill(true));
  expect(run.steps).toHaveLength(lesson.exercises.length);
  expect(lessonResult(run)).toEqual({ scored: 5, rightFirstTime: 5, accuracy: 100, perfect: true });
  expect(progress(run)).toBe(1);
});

it('a wrong answer is repeated once at the end, and accuracy counts the first try', () => {
  // Wrong on the 2nd scored exercise; the retry (6th answer) is wrong too.
  const run = play([true, false, true, true, true, false]);
  const retries = run.steps.filter((s) => s.isRetry);
  expect(retries).toHaveLength(1);
  expect(retries[0]!.exercise.type).toBe('true_false');
  expect(run.steps.at(-1)!.isRetry).toBe(true);
  // Getting the retry wrong doesn't queue it a third time.
  expect(run.steps).toHaveLength(lesson.exercises.length + 1);
  expect(lessonResult(run)).toEqual({ scored: 5, rightFirstTime: 4, accuracy: 80, perfect: false });
});

it('getting a retry right does not make the lesson perfect', () => {
  const run = play([false, true, true, true, true, true]);
  expect(lessonResult(run).perfect).toBe(false);
});

it('unscored steps (teaching cards, calculators) are not recorded', () => {
  const run = recordAnswer(startLesson(lesson), false); // step 0 is an info card
  expect(run.firstTry).toEqual({});
  expect(run.steps).toHaveLength(lesson.exercises.length);
});

it('advance never runs past the end', () => {
  let run = play(Array(SCORED).fill(true));
  run = advance(run);
  expect(run.index).toBe(run.steps.length);
  expect(currentStep(run)).toBeNull();
});
