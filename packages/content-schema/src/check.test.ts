import fixture from '../../../tests/fixtures/content/valid-unit.json';

import {
  checkAnswer,
  checkMatchPairs,
  checkNumberInput,
  checkOrderSteps,
  correctAnswerLines,
  formatNumber,
  parseNumberInput,
  runCalculator,
} from './check';
import type { Calculator, MatchPairs, NumberInput, OrderSteps } from './schema';
import { validateUnit } from './validate';

const unit = validateUnit(fixture).unit!;
const ex = unit.lessons[0]!.exercises;
const numberEx = ex[3] as NumberInput; // answer 150, tolerance 1, dollars
const pairsEx = ex[4] as MatchPairs;
const stepsEx = ex[5] as OrderSteps;
const calcEx = ex[6] as Calculator; // round(amount * 0.15, 2)

describe('reading typed numbers', () => {
  it.each([
    ['150', 150],
    ['$150', 150],
    ['$1,150.50', 1150.5],
    [' 15% ', 15],
    ['-3', -3],
    ['.5', 0.5],
    ['150.', 150],
  ])('%s → %s', (text, value) => expect(parseNumberInput(text)).toBe(value));

  it.each(['', 'abc', '1.2.3', '$', '1e5', '12abc'])('rejects %j', (text) =>
    expect(parseNumberInput(text)).toBeNull(),
  );
});

describe('marking answers', () => {
  it('multiple choice and true/false', () => {
    expect(checkAnswer(ex[1]!, { type: 'multiple_choice', choice: 1 }).correct).toBe(true);
    expect(checkAnswer(ex[1]!, { type: 'multiple_choice', choice: 0 }).correct).toBe(false);
    expect(checkAnswer(ex[2]!, { type: 'true_false', answer: true }).correct).toBe(true);
    expect(checkAnswer(ex[2]!, { type: 'true_false', answer: false }).correct).toBe(false);
  });

  it('number input respects the author tolerance and $ / , formatting', () => {
    expect(checkNumberInput(numberEx, '150').correct).toBe(true);
    expect(checkNumberInput(numberEx, '$151').correct).toBe(true);
    expect(checkNumberInput(numberEx, '149').correct).toBe(true);
    expect(checkNumberInput(numberEx, '152').correct).toBe(false);
    expect(checkNumberInput(numberEx, 'one fifty').correct).toBe(false);
  });

  it('number input with zero tolerance survives decimal rounding', () => {
    const tight = { ...numberEx, answer: 0.3, tolerance: 0 };
    expect(checkNumberInput(tight, String(0.1 + 0.2)).correct).toBe(true);
  });

  it('match pairs needs every pair right', () => {
    const right = pairsEx.pairs.map((p) => ({ ...p }));
    expect(checkMatchPairs(pairsEx, right).correct).toBe(true);
    const swapped = [
      { left: right[0]!.left, right: right[1]!.right },
      { left: right[1]!.left, right: right[0]!.right },
      right[2]!,
    ];
    expect(checkMatchPairs(pairsEx, swapped).correct).toBe(false);
    expect(checkMatchPairs(pairsEx, right.slice(0, 2)).correct).toBe(false);
  });

  it('order steps needs the exact order', () => {
    expect(checkOrderSteps(stepsEx, [...stepsEx.steps]).correct).toBe(true);
    expect(checkOrderSteps(stepsEx, [...stepsEx.steps].reverse()).correct).toBe(false);
  });

  it('a response for the wrong exercise type is wrong, not a crash', () => {
    expect(checkAnswer(ex[1]!, { type: 'true_false', answer: true }).correct).toBe(false);
  });
});

describe('calculator', () => {
  it('works out the formula from typed values', () => {
    expect(runCalculator(calcEx, { amount: '$1,000' })).toBe(150);
    expect(runCalculator(calcEx, { amount: '33.33' })).toBe(5);
  });

  it('returns null for missing or non-numeric inputs', () => {
    expect(runCalculator(calcEx, {})).toBeNull();
    expect(runCalculator(calcEx, { amount: 'lots' })).toBeNull();
  });
});

describe('formatting numbers', () => {
  it.each([
    [1150.5, 'dollars', '$1,150.50'],
    [150, 'dollars', '$150'],
    [-20, 'dollars', '-$20'],
    [15, 'percent', '15%'],
    [1234.5678, 'number', '1,234.5678'],
  ] as const)('%s as %s → %s', (value, format, text) =>
    expect(formatNumber(value, format)).toBe(text),
  );
});

describe('showing the correct answer', () => {
  it('gives readable lines for each scored type', () => {
    expect(correctAnswerLines(ex[1]!)).toHaveLength(1);
    expect(correctAnswerLines(ex[2]!)).toEqual(['True']);
    expect(correctAnswerLines(numberEx)).toEqual(['$150']);
    expect(correctAnswerLines(pairsEx)[0]).toBe(
      `${pairsEx.pairs[0]!.left} → ${pairsEx.pairs[0]!.right}`,
    );
    expect(correctAnswerLines(stepsEx)[0]).toBe(`1. ${stepsEx.steps[0]}`);
  });

  it('has nothing to show for unscored cards', () => {
    expect(correctAnswerLines(ex[0]!)).toEqual([]);
    expect(correctAnswerLines(calcEx)).toEqual([]);
  });
});
