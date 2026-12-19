import { EXERCISE_TYPES, validateUnit, type ExerciseType } from '@scaffold/content-schema';

import {
  addExercise,
  addLesson,
  blankExercise,
  duplicateExercise,
  moveExercise,
  moveLesson,
  newUnit,
  problemsUnder,
  removeExercise,
  removeLesson,
  updateExercise,
  updateUnit,
  usedIds,
  type DraftUnit,
} from './document';

/** Repeatable "random" numbers so IDs are predictable in tests. */
function seeded(seed = 1) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const FILLED: Record<ExerciseType, Record<string, unknown>> = {
  info_card: { body: 'GST is a tax added to most things sold in New Zealand.' },
  multiple_choice: {
    prompt: 'What is the GST rate?',
    options: ['10%', '15%'],
    answer: 1,
    explanation: 'It is 15%.',
  },
  true_false: { statement: 'GST is 15%.', explanation: 'It is.' },
  number_input: { prompt: 'GST on $100?', answer: 15, explanation: '15% of 100 is 15.' },
  match_pairs: {
    prompt: 'Match them',
    pairs: [
      { left: 'GST', right: 'Sales tax' },
      { left: 'ACC', right: 'Injury cover' },
      { left: 'PAYE', right: 'Wage tax' },
    ],
    explanation: 'Each tax has a job.',
  },
  order_steps: {
    prompt: 'Order these',
    steps: ['Quote', 'Do the job', 'Invoice'],
    explanation: 'Quote first.',
  },
  fill_blank: {
    sentence: 'GST is ___% of the price.',
    options: ['10', '15'],
    answer: 1,
    explanation: 'It is 15%.',
  },
  select_all: {
    prompt: 'Which are taxes?',
    options: ['GST', 'PAYE', 'A smoko'],
    answers: [0, 1],
    explanation: 'GST and PAYE are taxes.',
  },
  sort_buckets: {
    prompt: 'Sort them',
    buckets: ['Tax', 'Not tax'],
    items: [
      { text: 'GST', bucket: 0 },
      { text: 'Smoko', bucket: 1 },
      { text: 'PAYE', bucket: 0 },
    ],
    explanation: 'GST and PAYE are taxes.',
  },
  calculator: {
    prompt: 'Work out GST',
    inputs: [{ name: 'amount', label: 'Job price', format: 'dollars' }],
    formula: 'amount * 0.15',
    resultLabel: 'GST',
  },
};

function unitWith(type: ExerciseType, fill = true): DraftUnit {
  const unit = newUnit('GST basics', 'Money Basics', '2026-12-01', seeded());
  const card = { ...blankExercise(type, 'card-abcd'), ...(fill ? FILLED[type] : {}) };
  unit.lessons[0]!.exercises = [card as DraftUnit['lessons'][0]['exercises'][0]];
  return unit;
}

describe('new units', () => {
  it('get stable IDs from the title, a tidy course slug and one lesson', () => {
    const unit = newUnit('  GST basics ', 'Money Basics', '2026-12-01', seeded());
    expect(unit.id).toMatch(/^gst-basics-[a-z0-9]{4}$/);
    expect(unit.course).toBe('money-basics');
    expect(unit.title).toBe('GST basics');
    expect(unit.lessons).toHaveLength(1);
    expect(unit.lessons[0]!.exercises[0]!.type).toBe('info_card');
  });

  it('are not valid until the teaching card is written', () => {
    const result = validateUnit(newUnit('GST basics', 'money', '2026-12-01', seeded()));
    expect(result.ok).toBe(false);
    expect(result.problems.map((p) => p.where)).toEqual(['Lesson 1 › Exercise 1 › body']);
  });
});

describe('blank cards', () => {
  it.each(EXERCISE_TYPES)('%s: valid once filled in', (type) => {
    const result = validateUnit(unitWith(type));
    expect(result.problems).toEqual([]);
  });

  it.each(EXERCISE_TYPES)('%s: blank one is reported as unfinished, not crashed on', (type) => {
    const result = validateUnit(unitWith(type, false));
    expect(result.ok).toBe(false);
    expect(result.problems.length).toBeGreaterThan(0);
  });

  it('a number question has no answer until the author sets one', () => {
    const problems = validateUnit(unitWith('number_input', false)).problems;
    expect(problems.some((p) => p.path.at(-1) === 'answer' && p.message === 'Required')).toBe(true);
  });
});

describe('editing', () => {
  const base = () => newUnit('GST basics', 'money', '2026-12-01', seeded(7));

  it('adds cards after a position with unique IDs, and returns where it went', () => {
    let unit = base();
    const a = addExercise(unit, 0, 'true_false', undefined, seeded(2));
    expect(a.index).toBe(1);
    const b = addExercise(a.unit, 0, 'multiple_choice', 0, seeded(3));
    expect(b.index).toBe(1);
    unit = b.unit;
    expect(unit.lessons[0]!.exercises.map((e) => e.type)).toEqual([
      'info_card',
      'multiple_choice',
      'true_false',
    ]);
    expect(usedIds(unit).size).toBe(2 + 3); // unit + lesson + 3 cards
  });

  it('never reuses an ID, even when the random source repeats itself', () => {
    let unit = base();
    for (let i = 0; i < 20; i++) unit = addExercise(unit, 0, 'info_card').unit;
    expect(usedIds(unit).size).toBe(2 + 21);
  });

  it('moves cards and lessons, ignoring moves off either end', () => {
    let unit = addExercise(base(), 0, 'true_false').unit;
    unit = moveExercise(unit, 0, 1, 0);
    expect(unit.lessons[0]!.exercises[0]!.type).toBe('true_false');
    expect(moveExercise(unit, 0, 0, -1)).toBe(unit);
    expect(moveExercise(unit, 0, 1, 2)).toBe(unit);

    unit = addLesson(unit);
    unit = renameLesson2(unit);
    unit = moveLesson(unit, 1, 0);
    expect(unit.lessons[0]!.title).toBe('Second');
  });

  it('duplicates a card with a new ID, right after the original', () => {
    const unit = updateExercise(base(), 0, 0, { body: 'Hello' });
    const next = duplicateExercise(unit, 0, 0);
    const [a, b] = next.lessons[0]!.exercises;
    expect(b!.body).toBe('Hello');
    expect(b!.id).not.toBe(a!.id);
    // A deep copy: editing the copy's nested values never changes the original.
    const mc = addExercise(base(), 0, 'match_pairs').unit;
    const dup = duplicateExercise(mc, 0, 1);
    (dup.lessons[0]!.exercises[2]!.pairs as { left: string }[])[0]!.left = 'changed';
    expect((dup.lessons[0]!.exercises[1]!.pairs as { left: string }[])[0]!.left).toBe('');
  });

  it('keeps at least one lesson and one card', () => {
    const unit = base();
    expect(removeLesson(unit, 0)).toBe(unit);
    expect(removeExercise(unit, 0, 0).lessons[0]!.exercises).toHaveLength(1);
    const two = addExercise(unit, 0, 'true_false').unit;
    expect(removeExercise(two, 0, 0).lessons[0]!.exercises.map((e) => e.type)).toEqual([
      'true_false',
    ]);
  });

  it('never lets an edit change a card ID or type', () => {
    const unit = updateExercise(base(), 0, 0, { id: 'hacked-zzzz', type: 'calculator', body: 'x' });
    const card = unit.lessons[0]!.exercises[0]!;
    expect(card.type).toBe('info_card');
    expect(card.id).not.toBe('hacked-zzzz');
  });

  it('clearing a value removes it, and a cleared summary is dropped', () => {
    let unit = addExercise(base(), 0, 'number_input').unit;
    unit = updateExercise(unit, 0, 1, { answer: 15 });
    unit = updateExercise(unit, 0, 1, { answer: undefined });
    expect('answer' in unit.lessons[0]!.exercises[1]!).toBe(false);
    expect(updateUnit(base(), { summary: '   ' }).summary).toBeUndefined();
  });

  it('never changes the document it was given', () => {
    const unit = base();
    const before = JSON.stringify(unit);
    addExercise(unit, 0, 'calculator');
    updateExercise(unit, 0, 0, { body: 'changed' });
    moveLesson(addLesson(unit), 0, 1);
    expect(JSON.stringify(unit)).toBe(before);
  });
});

it('finds problems inside one card', () => {
  const problems = [
    { path: ['lessons', 0, 'exercises', 1, 'prompt'] },
    { path: ['lessons', 0, 'exercises', 10, 'prompt'] },
    { path: ['lessons', 1, 'exercises', 1, 'prompt'] },
  ];
  expect(problemsUnder(problems, ['lessons', 0, 'exercises', 1])).toHaveLength(1);
});

function renameLesson2(unit: DraftUnit): DraftUnit {
  return {
    ...unit,
    lessons: unit.lessons.map((l, i) => (i === 1 ? { ...l, title: 'Second' } : l)),
  };
}
