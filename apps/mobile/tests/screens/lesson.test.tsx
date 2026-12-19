import { parseReleaseBundle, type Exercise, type Lesson } from '@scaffold/content-schema';
import { fireEvent, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { Alert } from 'react-native';

import { ExerciseView } from '@/components/lesson/ExerciseView';
import { LessonPlayer } from '@/components/lesson/LessonPlayer';
import { renderWithTheme } from '@/test/renderWithTheme';

import fixture from '../../../../tests/fixtures/content/valid-unit.json';

jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success', Error: 'error' },
}));

const parsed = parseReleaseBundle(
  JSON.stringify({ schemaVersion: 1, release: 1, units: [fixture] }),
  1,
);
if (!parsed.ok) throw new Error('fixture should parse');
const lesson = parsed.bundle.units[0]!.lessons[0]!;
const byType = <T extends Exercise['type']>(t: T) =>
  lesson.exercises.find((e) => e.type === t) as Extract<Exercise, { type: T }>;

const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));
const isDisabled = (name: string) =>
  screen.getByRole('button', { name }).props.accessibilityState?.disabled === true;

async function show(exercise: Exercise) {
  const onContinue = jest.fn();
  await renderWithTheme(<ExerciseView exercise={exercise} onContinue={onContinue} />);
  return onContinue;
}

beforeEach(() => jest.clearAllMocks());

describe('each exercise type on the phone', () => {
  it('teaching card: Continue, not scored', async () => {
    const onContinue = await show(byType('info_card'));
    expect(screen.getByText(byType('info_card').body)).toBeTruthy();
    await press('Continue');
    expect(onContinue).toHaveBeenCalledWith(null);
  });

  it('multiple choice: Check off until picked; right → Nice one! + success buzz', async () => {
    const ex = byType('multiple_choice');
    const onContinue = await show(ex);
    expect(isDisabled('Check')).toBe(true);
    await press(ex.options[ex.answer]!);
    await press('Check');
    expect(screen.getByText('Nice one!')).toBeTruthy();
    expect(Haptics.notificationAsync).toHaveBeenCalledWith('success');
    await press('Continue');
    expect(onContinue).toHaveBeenCalledWith(true);
  });

  it('wrong answer: Not quite, the right answer, the explanation, error buzz', async () => {
    const ex = byType('multiple_choice');
    const onContinue = await show(ex);
    await press(ex.options.find((_, i) => i !== ex.answer)!);
    await press('Check');
    expect(screen.getByText('Not quite')).toBeTruthy();
    expect(screen.getByText('Correct answer:')).toBeTruthy();
    expect(screen.getAllByText(ex.options[ex.answer]!).length).toBeGreaterThan(1);
    expect(screen.getByText(ex.explanation)).toBeTruthy();
    expect(Haptics.notificationAsync).toHaveBeenCalledWith('error');
    await press('Continue');
    expect(onContinue).toHaveBeenCalledWith(false);
  });

  it('true or false', async () => {
    const ex = byType('true_false');
    await show(ex);
    await press(ex.answer ? 'True' : 'False');
    await press('Check');
    expect(screen.getByText('Nice one!')).toBeTruthy();
  });

  it('number: $ and commas are fine, within tolerance', async () => {
    const ex = byType('number_input');
    await show(ex);
    await fireEvent.changeText(
      screen.getByLabelText('Your answer'),
      `$${ex.answer - ex.tolerance}`,
    );
    await press('Check');
    expect(screen.getByText('Nice one!')).toBeTruthy();
  });

  it('match pairs: tap to pair, numbers show the pairs, Check once all are paired', async () => {
    const ex = byType('match_pairs');
    await show(ex);
    for (const [i, p] of ex.pairs.entries()) {
      expect(isDisabled('Check')).toBe(true);
      await press(p.left);
      await press(p.right);
      expect(screen.getByRole('button', { name: `${i + 1}, ${p.right}` })).toBeTruthy();
    }
    await press('Check');
    expect(screen.getByText('Nice one!')).toBeTruthy();
  });

  it('order steps: tap in order; tapping a placed step takes it back', async () => {
    const ex = byType('order_steps');
    await show(ex);
    await press(ex.steps[1]!);
    await press(`1, ${ex.steps[1]}`); // take it back
    for (const s of ex.steps) await press(s);
    await press('Check');
    expect(screen.getByText('Nice one!')).toBeTruthy();
  });

  it('calculator: live result, the disclaimer, and no Check', async () => {
    const ex = byType('calculator');
    const onContinue = await show(ex);
    await fireEvent.changeText(screen.getByLabelText(ex.inputs[0]!.label), '1,000');
    expect(screen.getByText('$150')).toBeTruthy();
    expect(
      screen.getByText('This is an estimate to help you learn, not financial advice'),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Check' })).toBeNull();
    await press('Continue');
    expect(onContinue).toHaveBeenCalledWith(null);
  });
});

describe('a whole lesson', () => {
  const short: Lesson = { ...lesson, exercises: [byType('info_card'), byType('true_false')] };
  const tf = byType('true_false');
  const right = tf.answer ? 'True' : 'False';
  const wrong = tf.answer ? 'False' : 'True';

  it('repeats a wrong answer once at the end, then shows an honest complete screen', async () => {
    const onExit = jest.fn();
    await renderWithTheme(<LessonPlayer lesson={short} onExit={onExit} />);
    await press('Continue');
    await press(wrong);
    await press('Check');
    await press('Continue');
    expect(screen.getByText("Let's try this one again")).toBeTruthy();
    await press(right);
    await press('Check');
    await press('Continue');

    expect(screen.getByText('Lesson complete')).toBeTruthy();
    expect(screen.getByText('0%')).toBeTruthy();
    expect(screen.getByText('0 of 1 right first time.')).toBeTruthy();
    // Never pretend XP was awarded.
    expect(screen.getByText(/isn't counted yet/)).toBeTruthy();
    expect(screen.getByRole('progressbar').props.accessibilityValue.now).toBe(100);
    await press('Continue');
    expect(onExit).toHaveBeenCalled();
  });

  it('a perfect run says so', async () => {
    await renderWithTheme(<LessonPlayer lesson={short} onExit={jest.fn()} />);
    await press('Continue');
    await press(right);
    await press('Check');
    await press('Continue');
    expect(screen.getByText('1 of 1 right first time. Perfect!')).toBeTruthy();
  });

  it('closing mid-lesson asks first, with the brief wording', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const onExit = jest.fn();
    await renderWithTheme(<LessonPlayer lesson={short} onExit={onExit} />);
    await press('Close lesson');
    expect(alert).toHaveBeenCalledWith(
      'Leave this lesson?',
      "Progress in this lesson won't be saved.",
      expect.any(Array),
    );
    expect(onExit).not.toHaveBeenCalled();
    const leave = (alert.mock.calls[0]![2] as { text: string; onPress?: () => void }[]).find(
      (b) => b.text === 'Leave',
    )!;
    leave.onPress!();
    expect(onExit).toHaveBeenCalled();
  });

  it('plays the full fixture lesson (all 7 types) to the end', async () => {
    await renderWithTheme(<LessonPlayer lesson={lesson} onExit={jest.fn()} />);
    await press('Continue'); // info
    await press(byType('multiple_choice').options[1]!);
    await press('Check');
    await press('Continue');
    await press('True');
    await press('Check');
    await press('Continue');
    await fireEvent.changeText(screen.getByLabelText('Your answer'), '150');
    await press('Check');
    await press('Continue');
    for (const p of byType('match_pairs').pairs) {
      await press(p.left);
      await press(p.right);
    }
    await press('Check');
    await press('Continue');
    for (const s of byType('order_steps').steps) await press(s);
    await press('Check');
    await press('Continue');
    await press('Continue'); // calculator
    expect(screen.getByText('5 of 5 right first time. Perfect!')).toBeTruthy();
    expect(screen.getByRole('progressbar').props.accessibilityValue.now).toBe(100);
  });
});
