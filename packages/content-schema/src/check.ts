/**
 * Answer checking: one set of rules, used by the app's lesson player and the
 * admin panel's "Play lesson", so both mark answers exactly the same way.
 */
import { evaluateFormula, parseFormula } from '@scaffold/shared';

import type {
  Calculator,
  Exercise,
  FillBlank,
  SelectAll,
  SortBuckets,
  MatchPairs,
  MultipleChoice,
  NumberInput,
  OrderSteps,
  TrueFalse,
} from './schema';

/** What the learner did, per exercise type. */
export type Response =
  | { type: 'multiple_choice'; choice: number }
  | { type: 'true_false'; answer: boolean }
  | { type: 'number_input'; text: string }
  | { type: 'match_pairs'; pairs: { left: string; right: string }[] }
  | { type: 'order_steps'; order: string[] }
  | { type: 'fill_blank'; choice: number }
  | { type: 'select_all'; choices: number[] }
  | { type: 'sort_buckets'; placements: { text: string; bucket: 0 | 1 }[] };

export type CheckResult = { correct: boolean };

/**
 * Reads what someone typed into a number box: "$1,150.50" → 1150.5, "15%" → 15.
 * Returns null if it isn't a number.
 */
export function parseNumberInput(text: string): number | null {
  const cleaned = text.trim().replace(/[$,%\s]/g, '');
  if (!/^-?(\d+(\.\d*)?|\.\d+)$/.test(cleaned)) return null;
  return Number(cleaned);
}

export function checkMultipleChoice(ex: MultipleChoice, choice: number): CheckResult {
  return { correct: choice === ex.answer };
}

export function checkTrueFalse(ex: TrueFalse, answer: boolean): CheckResult {
  return { correct: answer === ex.answer };
}

export function checkNumberInput(ex: NumberInput, text: string): CheckResult {
  const value = parseNumberInput(text);
  if (value === null) return { correct: false };
  // A tiny allowance so 0.1 + 0.2 style rounding never marks a right answer wrong.
  return { correct: Math.abs(value - ex.answer) <= ex.tolerance + 1e-9 };
}

export function checkMatchPairs(
  ex: MatchPairs,
  pairs: { left: string; right: string }[],
): CheckResult {
  if (pairs.length !== ex.pairs.length) return { correct: false };
  const right = new Map(ex.pairs.map((p) => [p.left, p.right]));
  return { correct: pairs.every((p) => right.get(p.left) === p.right) };
}

export function checkOrderSteps(ex: OrderSteps, order: string[]): CheckResult {
  return {
    correct: order.length === ex.steps.length && order.every((step, i) => step === ex.steps[i]),
  };
}

export function checkFillBlank(ex: FillBlank, choice: number): CheckResult {
  return { correct: choice === ex.answer };
}

/** Right only if exactly the right options are ticked: none missed, none extra. */
export function checkSelectAll(ex: SelectAll, choices: number[]): CheckResult {
  const want = new Set(ex.answers);
  const got = new Set(choices);
  return { correct: want.size === got.size && [...want].every((a) => got.has(a)) };
}

export function checkSortBuckets(
  ex: SortBuckets,
  placements: { text: string; bucket: 0 | 1 }[],
): CheckResult {
  if (placements.length !== ex.items.length) return { correct: false };
  const right = new Map(ex.items.map((i) => [i.text, i.bucket]));
  return { correct: placements.every((p) => right.get(p.text) === p.bucket) };
}

/** Marks any scored exercise. Info cards and calculators aren't scored. */
export function checkAnswer(ex: Exercise, response: Response): CheckResult {
  if (ex.type !== response.type) return { correct: false };
  switch (response.type) {
    case 'multiple_choice':
      return checkMultipleChoice(ex as MultipleChoice, response.choice);
    case 'true_false':
      return checkTrueFalse(ex as TrueFalse, response.answer);
    case 'number_input':
      return checkNumberInput(ex as NumberInput, response.text);
    case 'match_pairs':
      return checkMatchPairs(ex as MatchPairs, response.pairs);
    case 'order_steps':
      return checkOrderSteps(ex as OrderSteps, response.order);
    case 'fill_blank':
      return checkFillBlank(ex as FillBlank, response.choice);
    case 'select_all':
      return checkSelectAll(ex as SelectAll, response.choices);
    case 'sort_buckets':
      return checkSortBuckets(ex as SortBuckets, response.placements);
  }
}

/**
 * Works out a calculator exercise for the learner's numbers. Returns null if an
 * input is missing or not a number, or the result isn't a real number (e.g. ÷ 0).
 */
export function runCalculator(ex: Calculator, texts: Record<string, string>): number | null {
  const values: Record<string, number> = {};
  for (const input of ex.inputs) {
    const v = parseNumberInput(texts[input.name] ?? '');
    if (v === null) return null;
    values[input.name] = v;
  }
  return evaluateFormula(parseFormula(ex.formula), values);
}

/** Formats a number for display in NZ style: $1,150.50, 15%, 1,150. */
export function formatNumber(value: number, format: 'number' | 'dollars' | 'percent'): string {
  const fixed = format === 'dollars' && !Number.isInteger(value) ? 2 : undefined;
  const text = value.toLocaleString('en-NZ', {
    minimumFractionDigits: fixed ?? 0,
    maximumFractionDigits: fixed ?? 4,
  });
  if (format === 'dollars') return value < 0 ? `-$${text.slice(1)}` : `$${text}`;
  if (format === 'percent') return `${text}%`;
  return text;
}

/**
 * The correct answer as lines of text, for the feedback sheet after a miss
 * (prompt §4.4: "shows the correct answer plus a one or two sentence explanation").
 */
export function correctAnswerLines(ex: Exercise): string[] {
  switch (ex.type) {
    case 'multiple_choice':
      return [ex.options[ex.answer] ?? ''];
    case 'true_false':
      return [ex.answer ? 'True' : 'False'];
    case 'number_input':
      return [formatNumber(ex.answer, ex.format)];
    case 'match_pairs':
      return ex.pairs.map((p) => `${p.left} → ${p.right}`);
    case 'order_steps':
      return ex.steps.map((s, i) => `${i + 1}. ${s}`);
    case 'fill_blank':
      return [ex.sentence.replace('___', ex.options[ex.answer] ?? '___')];
    case 'select_all':
      return ex.answers.map((a) => ex.options[a] ?? '');
    case 'sort_buckets':
      return ex.buckets.map(
        (name, b) =>
          `${name}: ${ex.items
            .filter((i) => i.bucket === b)
            .map((i) => i.text)
            .join(', ')}`,
      );
    case 'info_card':
    case 'calculator':
      return [];
  }
}
