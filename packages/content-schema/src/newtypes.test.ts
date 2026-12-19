import fixture from '../../../tests/fixtures/content/valid-unit.json';

import { checkAnswer, correctAnswerLines } from './check';
import type { Exercise, FillBlank, SelectAll, SortBuckets } from './schema';
import { validateUnit } from './validate';

const unit = validateUnit(fixture).unit!;
const [blank, select, sort] = unit.lessons[1]!.exercises as [FillBlank, SelectAll, SortBuckets];

/** The fixture with one exercise of lesson 2 swapped for `ex`. */
function problemsWith(index: number, ex: Record<string, unknown>) {
  const copy = structuredClone(fixture);
  (copy.lessons[1]!.exercises as unknown[])[index] = ex;
  return validateUnit(copy).problems.map((p) => p.message);
}

describe('fill the gap', () => {
  it('marks the chosen word', () => {
    expect(checkAnswer(blank, { type: 'fill_blank', choice: 1 }).correct).toBe(true);
    expect(checkAnswer(blank, { type: 'fill_blank', choice: 0 }).correct).toBe(false);
  });
  it('shows the full sentence as the right answer', () => {
    expect(correctAnswerLines(blank)).toEqual(['The fixture word is blue.']);
  });
  it.each([
    ['no gap', 'There is no gap here.'],
    ['two gaps', 'Two ___ gaps ___ here.'],
  ])('needs exactly one gap (%s)', (_n, sentence) => {
    expect(problemsWith(0, { ...blank, sentence })).toContain(
      'Put exactly one gap in the sentence, written as ___ (three underscores)',
    );
  });
  it('the answer must be an option', () => {
    expect(problemsWith(0, { ...blank, answer: 5 })).toContain(
      'The answer must be one of the options',
    );
  });
});

describe('select all that apply', () => {
  it('is right only with exactly the right ones, in any order', () => {
    const mark = (choices: number[]) =>
      checkAnswer(select, { type: 'select_all', choices }).correct;
    expect(mark([3, 1])).toBe(true);
    expect(mark([1])).toBe(false); // one missed
    expect(mark([1, 2, 3])).toBe(false); // one extra
    expect(mark([])).toBe(false);
  });
  it('lists each right option', () => {
    expect(correctAnswerLines(select)).toEqual(['2', '4']);
  });
  it('needs at least one wrong option, no repeats, and answers that exist', () => {
    expect(problemsWith(1, { ...select, answers: [0, 1, 2, 3] })).toContain(
      'At least one option must be wrong, or there is nothing to choose',
    );
    expect(problemsWith(1, { ...select, answers: [1, 1] })).toContain('An option is ticked twice');
    expect(problemsWith(1, { ...select, answers: [9] })).toContain(
      'Every right answer must be one of the options',
    );
    expect(problemsWith(1, { ...select, answers: [] })).toContain('Tick at least one right answer');
  });
});

describe('sort into two groups', () => {
  const placements = sort.items.map((i) => ({ text: i.text, bucket: i.bucket }));
  it('is right only when every item is in its group', () => {
    expect(checkAnswer(sort, { type: 'sort_buckets', placements }).correct).toBe(true);
    const wrong = placements.map((p, i) => (i === 0 ? { ...p, bucket: 1 as const } : p));
    expect(checkAnswer(sort, { type: 'sort_buckets', placements: wrong }).correct).toBe(false);
    expect(
      checkAnswer(sort, { type: 'sort_buckets', placements: placements.slice(1) }).correct,
    ).toBe(false);
  });
  it('shows each group with its items', () => {
    expect(correctAnswerLines(sort)).toEqual(['Even: 2, 4', 'Odd: 3']);
  });
  it('needs both groups used, different group names and different items', () => {
    const allEven = sort.items.map((i) => ({ ...i, bucket: 0 }));
    expect(problemsWith(2, { ...sort, items: allEven })).toContain(
      'Put at least one item in each group',
    );
    expect(problemsWith(2, { ...sort, buckets: ['Even', 'even'] })).toContain(
      'The two groups need different names',
    );
    expect(problemsWith(2, { ...sort, buckets: ['Only one'] }).length).toBeGreaterThan(0);
  });
});

it('the new types still get the wording rules', () => {
  expect(problemsWith(0, { ...blank, sentence: 'Our advice: ___.' }).join(' ')).toMatch(
    /never gives advice/,
  );
});

it('a response for a different type is marked wrong', () => {
  expect(checkAnswer(select as Exercise, { type: 'fill_blank', choice: 1 }).correct).toBe(false);
});
