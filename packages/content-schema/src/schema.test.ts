import fixture from '../../../tests/fixtures/content/valid-unit.json';

import { canonicalJson } from './canonical';
import { newContentId, slugify } from './ids';
import { CALCULATOR_DISCLAIMER, EXERCISE_TYPES } from './schema';
import { describePath, validateUnit } from './validate';

/** Loosely typed on purpose: these tests deliberately break the content. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Draft = any;

/** A deep copy of the fixture to break in one place. */
const unit = (): Draft => structuredClone(fixture);
const ex = (u: Draft, i: number): Draft => u.lessons[0].exercises[i];

function problemsOf(u: unknown) {
  const r = validateUnit(u);
  return r.ok ? [] : r.problems.map((p) => `${p.where}: ${p.message}`);
}

describe('content schema', () => {
  it('accepts a unit using every exercise type', () => {
    const r = validateUnit(fixture);
    expect(r.problems).toEqual([]);
    const types = r.unit!.lessons.flatMap((l) => l.exercises.map((e) => e.type));
    expect(types).toEqual([...EXERCISE_TYPES]);
  });

  it('fills in defaults authors can leave out', () => {
    const r = validateUnit(fixture);
    const lesson = r.unit!.lessons[0]!;
    expect(lesson.selection).toEqual({ mode: 'fixed' });
    const mc = lesson.exercises[1];
    expect(mc?.type === 'multiple_choice' && mc.lockOrder).toBe(false);
  });

  it.each([
    [
      'explanation is required on scored exercises',
      (u: Draft) => delete ex(u, 1).explanation,
      /Exercise 2 › explanation: Required/,
    ],
    ['info cards max 40 words', (u: Draft) => (ex(u, 0).body = 'word '.repeat(41)), /40 words/],
    [
      'answer must be an option',
      (u: Draft) => (ex(u, 1).answer = 3),
      /answer: The answer must be one of the options/,
    ],
    ['2–4 options', (u: Draft) => (ex(u, 1).options = ['A']), /at least 2 options/],
    ['match pairs 3–5', (u: Draft) => ex(u, 4).pairs.pop(), /at least 3 pairs/],
    [
      'order steps 3–6',
      (u: Draft) => (ex(u, 5).steps = ['a', 'b', 'c', 'd', 'e', 'f', 'g']),
      /at most 6 steps/,
    ],
    ['duplicate steps', (u: Draft) => (ex(u, 5).steps = ['a', 'A', 'b']), /Two steps are the same/],
    ['negative tolerance', (u: Draft) => (ex(u, 3).tolerance = -1), /tolerance/],
    ['unknown exercise type', (u: Draft) => (ex(u, 0).type = 'drag_drop'), /Unknown exercise type/],
    [
      'calculator formula must be safe',
      (u: Draft) => (ex(u, 6).formula = 'eval(amount)'),
      /Formula problem: "eval" isn't a known function/,
    ],
    [
      'calculator formula inputs must be declared',
      (u: Draft) => (ex(u, 6).formula = 'amount * rate'),
      /uses "rate", but there's no input/,
    ],
    ['factsAsOf is required', (u: Draft) => delete u.factsAsOf, /factsAsOf: Required/],
    [
      'factsAsOf must be a date',
      (u: Draft) => (u.factsAsOf = '1 Dec 2026'),
      /factsAsOf: Use a date like 2026-12-01/,
    ],
    [
      'IDs must be unique across the unit',
      (u: Draft) => (ex(u, 2).id = 'card-cccc'),
      /"card-cccc" is used twice/,
    ],
    [
      'IDs must have the random suffix',
      (u: Draft) => (ex(u, 2).id = 'true-false'),
      /IDs look like/,
    ],
    [
      'a lesson needs exercises',
      (u: Draft) => (u.lessons[0].exercises = []),
      /at least 1 exercise/,
    ],
    [
      'the word "advice" is not allowed',
      (u: Draft) => (ex(u, 0).body = 'Our advice: register for GST.'),
      /never gives advice/,
    ],
    [
      '"advise" is not allowed either',
      (u: Draft) => (ex(u, 2).explanation = 'We advise you to save.'),
      /never gives advice/,
    ],
    [
      'no alcohol references',
      (u: Draft) => (ex(u, 1).options[0] = 'A beer at the pub'),
      /No alcohol references/,
    ],
  ])('rejects: %s', (_name, breakIt, expected) => {
    const u = unit();
    breakIt(u);
    expect(problemsOf(u).join('\n')).toMatch(expected);
  });

  it('does not flag words that only contain a banned word', () => {
    const u = unit();
    ex(u, 0).body = 'Publish your invoice before the brewing storm.';
    expect(problemsOf(u)).toEqual([]);
  });

  it('the calculator disclaimer is fixed text', () => {
    expect(CALCULATOR_DISCLAIMER).toBe(
      'This is an estimate to help you learn, not financial advice',
    );
  });
});

describe('helpers', () => {
  it('describes paths in plain English', () => {
    expect(describePath(['lessons', 0, 'exercises', 2, 'explanation'])).toBe(
      'Lesson 1 › Exercise 3 › explanation',
    );
    expect(describePath([])).toBe('Unit');
  });

  it('makes valid, stable-looking IDs', () => {
    expect(slugify('What GST actually is!')).toBe('what-gst-actually-is');
    expect(slugify('Māori & tax')).toBe('maori-tax');
    const id = newContentId('GST basics', () => 0);
    expect(id).toBe('gst-basics-aaaa');
  });

  it('canonical JSON ignores key order', () => {
    expect(canonicalJson({ b: 1, a: [{ d: 2, c: 3 }] })).toBe(
      canonicalJson({ a: [{ c: 3, d: 2 }], b: 1 }),
    );
    expect(canonicalJson({ a: 1, b: undefined })).toBe('{"a":1}');
  });
});
