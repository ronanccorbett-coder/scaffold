/**
 * The shape of lesson content: Unit → Lesson → Exercise (plan §3, prompt §5).
 * One unit is one YAML file / one document in the database. Every tool that
 * touches content (CLI, admin panel, app, database tests) validates with this.
 */
import { formulaInputs, parseFormula, FormulaError } from '@scaffold/shared';
import { z } from 'zod';

/** Shown under every calculator result (CLAUDE.md, prompt §3). Never edited by authors. */
export const CALCULATOR_DISCLAIMER = 'This is an estimate to help you learn, not financial advice';

export const SCHEMA_VERSION = 1;

// ── Building blocks ────────────────────────────────────────────────

/** Stable ID: a slug plus a 4-character random suffix, e.g. "what-gst-is-k3v9". */
export const ContentId = z
  .string()
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*-[a-z0-9]{4}$/,
    'IDs look like "what-gst-is-k3v9": lowercase words and dashes, then 4 random letters or numbers',
  );

const text = (max: number) =>
  z.string().trim().min(1, 'Required').max(max, `Keep this to ${max} characters or fewer`);

const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Plain ISO date, e.g. "2026-12-01". */
const IsoDate = z.iso.date('Use a date like 2026-12-01');

/** How a number is shown and typed: plain, $ or %. */
export const NumberFormat = z.enum(['number', 'dollars', 'percent']);

/** Shown when a scored answer is wrong. One or two sentences (prompt §4.4). */
const Explanation = text(300);

// ── Exercise types (prompt §5) ─────────────────────────────────────

const base = { id: ContentId };

export const InfoCard = z.object({
  ...base,
  type: z.literal('info_card'),
  title: text(60).optional(),
  body: text(400).refine((s) => wordCount(s) <= 40, 'Keep teaching cards to 40 words or fewer'),
});

export const MultipleChoice = z
  .object({
    ...base,
    type: z.literal('multiple_choice'),
    prompt: text(160),
    options: z.array(text(80)).min(2, 'Give at least 2 options').max(4, 'Give at most 4 options'),
    /** Which option is right, counting from 0. */
    answer: z.number().int().min(0),
    /** Keep options in the written order instead of shuffling them. */
    lockOrder: z.boolean().default(false),
    explanation: Explanation,
  })
  .refine((e) => e.answer < e.options.length, {
    message: 'The answer must be one of the options',
    path: ['answer'],
  })
  .refine((e) => new Set(e.options.map((o) => o.toLowerCase())).size === e.options.length, {
    message: 'Two options are the same',
    path: ['options'],
  });

export const TrueFalse = z.object({
  ...base,
  type: z.literal('true_false'),
  statement: text(160),
  answer: z.boolean(),
  explanation: Explanation,
});

export const NumberInput = z.object({
  ...base,
  type: z.literal('number_input'),
  prompt: text(160),
  answer: z.number().finite(),
  /** How far off still counts as right, e.g. 1 means ±1. */
  tolerance: z.number().min(0).default(0),
  format: NumberFormat.default('number'),
  explanation: Explanation,
});

export const MatchPairs = z
  .object({
    ...base,
    type: z.literal('match_pairs'),
    prompt: text(160),
    pairs: z
      .array(z.object({ left: text(40), right: text(40) }))
      .min(3, 'Give at least 3 pairs')
      .max(5, 'Give at most 5 pairs'),
    explanation: Explanation,
  })
  .refine(
    (e) =>
      new Set(e.pairs.map((p) => p.left.toLowerCase())).size === e.pairs.length &&
      new Set(e.pairs.map((p) => p.right.toLowerCase())).size === e.pairs.length,
    { message: 'Each left item and each right item must be different', path: ['pairs'] },
  );

export const OrderSteps = z
  .object({
    ...base,
    type: z.literal('order_steps'),
    prompt: text(160),
    /** Written in the RIGHT order. The app shuffles them. */
    steps: z.array(text(80)).min(3, 'Give at least 3 steps').max(6, 'Give at most 6 steps'),
    explanation: Explanation,
  })
  .refine((e) => new Set(e.steps.map((s) => s.toLowerCase())).size === e.steps.length, {
    message: 'Two steps are the same',
    path: ['steps'],
  });

/** Tap the word that fills the gap. The sentence holds one "___" where the answer goes. */
export const FillBlank = z
  .object({
    ...base,
    type: z.literal('fill_blank'),
    /** The sentence with exactly one gap written as ___ (three underscores). */
    sentence: text(200),
    options: z.array(text(40)).min(2, 'Give at least 2 options').max(4, 'Give at most 4 options'),
    /** Which option fills the gap, counting from 0. */
    answer: z.number().int().min(0),
    explanation: Explanation,
  })
  .refine((e) => e.sentence.split('___').length === 2, {
    message: 'Put exactly one gap in the sentence, written as ___ (three underscores)',
    path: ['sentence'],
  })
  .refine((e) => e.answer < e.options.length, {
    message: 'The answer must be one of the options',
    path: ['answer'],
  })
  .refine((e) => new Set(e.options.map((o) => o.toLowerCase())).size === e.options.length, {
    message: 'Two options are the same',
    path: ['options'],
  });

/** Tick every right answer. At least one option must be right and one wrong. */
export const SelectAll = z
  .object({
    ...base,
    type: z.literal('select_all'),
    prompt: text(160),
    options: z.array(text(80)).min(3, 'Give at least 3 options').max(6, 'Give at most 6 options'),
    /** Every right option, counting from 0. */
    answers: z.array(z.number().int().min(0)).min(1, 'Tick at least one right answer'),
    explanation: Explanation,
  })
  .refine((e) => e.answers.every((a) => a < e.options.length), {
    message: 'Every right answer must be one of the options',
    path: ['answers'],
  })
  .refine((e) => new Set(e.answers).size === e.answers.length, {
    message: 'An option is ticked twice',
    path: ['answers'],
  })
  .refine((e) => e.answers.length < e.options.length, {
    message: 'At least one option must be wrong, or there is nothing to choose',
    path: ['answers'],
  })
  .refine((e) => new Set(e.options.map((o) => o.toLowerCase())).size === e.options.length, {
    message: 'Two options are the same',
    path: ['options'],
  });

/** Sort each item into one of two groups (e.g. "Can claim" / "Can't claim"). */
export const SortBuckets = z
  .object({
    ...base,
    type: z.literal('sort_buckets'),
    prompt: text(160),
    buckets: z.tuple([text(30), text(30)]),
    items: z
      .array(z.object({ text: text(60), bucket: z.union([z.literal(0), z.literal(1)]) }))
      .min(3, 'Give at least 3 items')
      .max(6, 'Give at most 6 items'),
    explanation: Explanation,
  })
  .refine((e) => e.buckets[0].toLowerCase() !== e.buckets[1].toLowerCase(), {
    message: 'The two groups need different names',
    path: ['buckets'],
  })
  .refine((e) => e.items.some((i) => i.bucket === 0) && e.items.some((i) => i.bucket === 1), {
    message: 'Put at least one item in each group',
    path: ['items'],
  })
  .refine((e) => new Set(e.items.map((i) => i.text.toLowerCase())).size === e.items.length, {
    message: 'Two items are the same',
    path: ['items'],
  });

export const CalculatorInput = z.object({
  /** Used in the formula, e.g. "price". Letters, numbers and _ only. */
  name: z
    .string()
    .regex(/^[a-z][a-z0-9_]*$/, 'Use lowercase letters, numbers and _ (e.g. job_price)'),
  label: text(40),
  format: NumberFormat.default('number'),
  default: z.number().finite().optional(),
});

/** Not scored: the learner types their own numbers. Always shows CALCULATOR_DISCLAIMER. */
export const Calculator = z
  .object({
    ...base,
    type: z.literal('calculator'),
    prompt: text(160),
    inputs: z.array(CalculatorInput).min(1).max(4, 'Use at most 4 inputs'),
    formula: z.string().min(1, 'Required'),
    resultLabel: text(40),
    resultFormat: NumberFormat.default('number'),
  })
  .superRefine((e, ctx) => {
    const names = e.inputs.map((i) => i.name);
    if (new Set(names).size !== names.length) {
      ctx.addIssue({ code: 'custom', message: 'Two inputs have the same name', path: ['inputs'] });
    }
    try {
      for (const used of formulaInputs(parseFormula(e.formula))) {
        if (!names.includes(used)) {
          ctx.addIssue({
            code: 'custom',
            message: `The formula uses "${used}", but there's no input with that name`,
            path: ['formula'],
          });
        }
      }
    } catch (err) {
      if (!(err instanceof FormulaError)) throw err;
      ctx.addIssue({
        code: 'custom',
        message: `Formula problem: ${err.message}`,
        path: ['formula'],
      });
    }
  });

export const Exercise = z.discriminatedUnion('type', [
  InfoCard,
  MultipleChoice,
  TrueFalse,
  NumberInput,
  MatchPairs,
  OrderSteps,
  Calculator,
  FillBlank,
  SelectAll,
  SortBuckets,
]);

export const EXERCISE_TYPES = [
  'info_card',
  'multiple_choice',
  'true_false',
  'number_input',
  'match_pairs',
  'order_steps',
  'calculator',
  'fill_blank',
  'select_all',
  'sort_buckets',
] as const;
export type ExerciseType = (typeof EXERCISE_TYPES)[number];

/** Every type except info_card and calculator is marked right or wrong. */
export const SCORED_TYPES: readonly ExerciseType[] = [
  'multiple_choice',
  'true_false',
  'number_input',
  'match_pairs',
  'order_steps',
  'fill_blank',
  'select_all',
  'sort_buckets',
];

// ── Lessons and units ──────────────────────────────────────────────

/** MVP: "fixed" plays every exercise in order. "sample" is reserved for a later session generator. */
export const Selection = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('fixed') }),
  z.object({ mode: z.literal('sample'), count: z.number().int().min(1) }),
]);

export const Lesson = z.object({
  id: ContentId,
  title: text(60),
  selection: Selection.default({ mode: 'fixed' }),
  exercises: z.array(Exercise).min(1, 'A lesson needs at least 1 exercise').max(20),
});

export const Unit = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION),
    id: ContentId,
    /** Which course this unit belongs to, e.g. "money-basics". */
    course: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase words and dashes'),
    title: text(60),
    summary: text(160).optional(),
    /** The date the facts (rates, thresholds, rules) were checked (addendum C). */
    factsAsOf: IsoDate,
    lessons: z.array(Lesson).min(1, 'A unit needs at least 1 lesson'),
  })
  .superRefine((unit, ctx) => {
    const seen = new Map<string, string>();
    const check = (id: string, path: (string | number)[]) => {
      if (seen.has(id)) {
        ctx.addIssue({ code: 'custom', message: `The ID "${id}" is used twice`, path });
      }
      seen.set(id, path.join('.'));
    };
    check(unit.id, ['id']);
    unit.lessons.forEach((lesson, li) => {
      check(lesson.id, ['lessons', li, 'id']);
      lesson.exercises.forEach((ex, ei) => check(ex.id, ['lessons', li, 'exercises', ei, 'id']));
      if (lesson.selection.mode === 'sample' && lesson.selection.count > lesson.exercises.length) {
        ctx.addIssue({
          code: 'custom',
          message: 'Sample count is more than the number of exercises',
          path: ['lessons', li, 'selection', 'count'],
        });
      }
    });
    for (const { path, value } of textFields(unit)) {
      for (const rule of WORDING_RULES) {
        if (rule.pattern.test(value)) ctx.addIssue({ code: 'custom', message: rule.message, path });
      }
    }
  });

export type InfoCard = z.infer<typeof InfoCard>;
export type MultipleChoice = z.infer<typeof MultipleChoice>;
export type TrueFalse = z.infer<typeof TrueFalse>;
export type NumberInput = z.infer<typeof NumberInput>;
export type MatchPairs = z.infer<typeof MatchPairs>;
export type OrderSteps = z.infer<typeof OrderSteps>;
export type Calculator = z.infer<typeof Calculator>;
export type FillBlank = z.infer<typeof FillBlank>;
export type SelectAll = z.infer<typeof SelectAll>;
export type SortBuckets = z.infer<typeof SortBuckets>;
export type Exercise = z.infer<typeof Exercise>;
export type Lesson = z.infer<typeof Lesson>;
export type Unit = z.infer<typeof Unit>;
/** What an author writes: defaults (like tolerance: 0) may be left out. */
export type UnitInput = z.input<typeof Unit>;

// ── Wording rules (CLAUDE.md "Hard product rules") ─────────────────

export const WORDING_RULES = [
  {
    pattern: /\badvi[cs]e\w*/i,
    message:
      'Scaffold teaches, it never gives advice: don\'t use "advice" or "advise". Explain how it works instead.',
  },
  {
    pattern: /\b(alcohol\w*|beers?|wines?|booze|liquor|brew(ery|ski)?s?|pubs?|piss-?ups?)\b/i,
    message: 'No alcohol references anywhere in Scaffold (some learners are under 18)',
  },
] as const;

/** Every piece of learner-facing text in a unit, with its location. */
function* textFields(
  value: unknown,
  path: (string | number)[] = [],
): Generator<{
  path: (string | number)[];
  value: string;
}> {
  if (typeof value === 'string') {
    const key = path[path.length - 1];
    // IDs, course slugs, formulas and input names aren't shown to learners.
    if (
      ![
        'id',
        'course',
        'formula',
        'name',
        'factsAsOf',
        'type',
        'mode',
        'format',
        'resultFormat',
      ].includes(String(key))
    ) {
      yield { path, value };
    }
  } else if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) yield* textFields(value[i], [...path, i]);
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) yield* textFields(v, [...path, k]);
  }
}
