import { validateUnit, type Exercise, type Lesson } from '@scaffold/content-schema';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import fixture from '../../../../../tests/fixtures/content/valid-unit.json';

import { ExerciseStep } from './ExerciseStep';
import { LessonPlayer } from './LessonPlayer';

const unit = validateUnit(fixture).unit!;
const lesson = unit.lessons[0]!;
const all = unit.lessons.flatMap((l) => l.exercises);
const byType = (type: Exercise['type']) => all.find((e) => e.type === type)!;

function setup(exercise: Exercise) {
  const onContinue = jest.fn();
  render(<ExerciseStep exercise={exercise} onContinue={onContinue} />);
  return { user: userEvent.setup(), onContinue };
}

const check = () => screen.getByRole('button', { name: 'Check' });

describe('each card type, played like a learner', () => {
  it('teaching card: just Continue, not scored', async () => {
    const ex = byType('info_card') as Extract<Exercise, { type: 'info_card' }>;
    const { user, onContinue } = setup(ex);
    expect(screen.getByText(ex.body)).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(onContinue).toHaveBeenCalledWith(null);
  });

  it('multiple choice: Check is off until a pick, then right → Nice one!', async () => {
    const ex = byType('multiple_choice') as Extract<Exercise, { type: 'multiple_choice' }>;
    const { user, onContinue } = setup(ex);
    expect((check() as HTMLButtonElement).disabled).toBe(true);
    await user.click(screen.getByRole('button', { name: ex.options[ex.answer]! }));
    await user.click(check());
    expect(screen.getByText('Nice one!')).toBeTruthy();
    expect(screen.queryByText(ex.explanation)).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(onContinue).toHaveBeenCalledWith(true);
  });

  it('multiple choice: wrong → Not quite, the right answer and the explanation', async () => {
    const ex = byType('multiple_choice') as Extract<Exercise, { type: 'multiple_choice' }>;
    const { user, onContinue } = setup(ex);
    const wrong = ex.options.find((_, i) => i !== ex.answer)!;
    await user.click(screen.getByRole('button', { name: wrong }));
    await user.click(check());
    const sheet = screen.getByRole('status');
    expect(within(sheet).getByText('Not quite')).toBeTruthy();
    expect(within(sheet).getByText(ex.options[ex.answer]!)).toBeTruthy();
    expect(within(sheet).getByText(ex.explanation)).toBeTruthy();
    // Answers are locked once checked.
    expect((screen.getByRole('button', { name: wrong }) as HTMLButtonElement).disabled).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(onContinue).toHaveBeenCalledWith(false);
  });

  it('true or false', async () => {
    const ex = byType('true_false') as Extract<Exercise, { type: 'true_false' }>;
    const { user } = setup(ex);
    await user.click(screen.getByRole('button', { name: ex.answer ? 'False' : 'True' }));
    await user.click(check());
    expect(screen.getByText('Not quite')).toBeTruthy();
  });

  it('number: accepts $ and commas, within the tolerance', async () => {
    const ex = byType('number_input') as Extract<Exercise, { type: 'number_input' }>;
    const { user } = setup(ex);
    await user.type(screen.getByLabelText('Your answer'), `$${ex.answer + ex.tolerance}`);
    await user.click(check());
    expect(screen.getByText('Nice one!')).toBeTruthy();
  });

  it('match pairs: tap left then right; all pairs needed before Check', async () => {
    const ex = byType('match_pairs') as Extract<Exercise, { type: 'match_pairs' }>;
    const { user } = setup(ex);
    for (const [i, p] of ex.pairs.entries()) {
      expect((check() as HTMLButtonElement).disabled).toBe(true);
      await user.click(screen.getByRole('button', { name: p.left }));
      await user.click(screen.getByRole('button', { name: p.right }));
      // Paired items show a number, not just a colour.
      expect(document.querySelectorAll('.pair-number')).toHaveLength((i + 1) * 2);
    }
    await user.click(check());
    expect(screen.getByText('Nice one!')).toBeTruthy();
  });

  it('match pairs: tapping a paired item undoes it', async () => {
    const ex = byType('match_pairs') as Extract<Exercise, { type: 'match_pairs' }>;
    const { user } = setup(ex);
    const [a] = ex.pairs;
    await user.click(screen.getByRole('button', { name: a!.left }));
    await user.click(screen.getByRole('button', { name: a!.right }));
    expect(document.querySelectorAll('.pair-number')).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: `1 ${a!.right}` }));
    expect(document.querySelectorAll('.pair-number')).toHaveLength(0);
  });

  it('order steps: tap in order; a wrong order shows the right one', async () => {
    const ex = byType('order_steps') as Extract<Exercise, { type: 'order_steps' }>;
    const { user } = setup(ex);
    for (const step of [...ex.steps].reverse()) {
      await user.click(screen.getByRole('button', { name: step }));
    }
    await user.click(check());
    const sheet = screen.getByRole('status');
    expect(within(sheet).getByText('Not quite')).toBeTruthy();
    expect(within(sheet).getByText(`1. ${ex.steps[0]}`)).toBeTruthy();
  });

  it('calculator: live result and the disclaimer, never scored', async () => {
    const ex = byType('calculator') as Extract<Exercise, { type: 'calculator' }>;
    const { user, onContinue } = setup(ex);
    const box = screen.getByLabelText(ex.inputs[0]!.label);
    await user.clear(box);
    await user.type(box, '1000');
    expect(screen.getByText('$150')).toBeTruthy();
    expect(
      screen.getByText('This is an estimate to help you learn, not financial advice'),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Check' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(onContinue).toHaveBeenCalledWith(null);
  });
});

describe('newer card types in the preview', () => {
  it('fill the gap', async () => {
    const { user } = setup(byType('fill_blank'));
    expect(screen.getByLabelText('The fixture word is blank.')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'blue' }));
    expect(screen.getByLabelText('The fixture word is blue.')).toBeTruthy();
    await user.click(check());
    expect(screen.getByText('Nice one!')).toBeTruthy();
  });

  it('select all: ticks toggle and an extra tick is wrong', async () => {
    const { user } = setup(byType('select_all'));
    for (const n of ['2', '4', '1']) await user.click(screen.getByRole('checkbox', { name: n }));
    expect(screen.getByRole('checkbox', { name: '1' }).getAttribute('aria-checked')).toBe('true');
    await user.click(check());
    expect(screen.getByText('Not quite')).toBeTruthy();
  });

  it('sort into groups', async () => {
    const ex = byType('sort_buckets') as Extract<Exercise, { type: 'sort_buckets' }>;
    const { user } = setup(ex);
    for (let i = 0; i < ex.items.length; i++) {
      const current = document.querySelector('.sort-card strong')!.textContent!;
      const b = ex.items.find((it) => it.text === current)!.bucket;
      await user.click(screen.getByRole('button', { name: ex.buckets[b]! }));
    }
    await user.click(check());
    expect(screen.getByText('Nice one!')).toBeTruthy();
  });
});

describe('a whole lesson', () => {
  const small: Lesson = {
    ...lesson,
    exercises: [byType('info_card'), byType('true_false')],
  };

  it('repeats a wrong answer at the end, then shows the result', async () => {
    const user = userEvent.setup();
    const ex = byType('true_false') as Extract<Exercise, { type: 'true_false' }>;
    const right = ex.answer ? 'True' : 'False';
    const wrong = ex.answer ? 'False' : 'True';
    render(<LessonPlayer lesson={small} onClose={jest.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Continue' })); // teaching card
    await user.click(screen.getByRole('button', { name: wrong }));
    await user.click(check());
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(screen.getByText("Let's try this one again")).toBeTruthy();
    await user.click(screen.getByRole('button', { name: right }));
    await user.click(check());
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(screen.getByText('Lesson complete')).toBeTruthy();
    expect(screen.getByText('0%')).toBeTruthy();
    expect(screen.getByText('0 of 1 right first time.')).toBeTruthy();
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('100');
  });

  it('Play again starts over; close calls onClose', async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    render(
      <LessonPlayer lesson={{ ...small, exercises: [byType('info_card')] }} onClose={onClose} />,
    );
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await user.click(screen.getByRole('button', { name: 'Play again' }));
    expect(screen.getByRole('button', { name: 'Continue' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Close lesson' }));
    expect(onClose).toHaveBeenCalled();
  });
});
