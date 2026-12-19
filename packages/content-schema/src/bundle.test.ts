import fixture from '../../../tests/fixtures/content/valid-unit.json';

import { findLesson, parseReleaseBundle } from './bundle';

const good = (release = 3) => JSON.stringify({ schemaVersion: 1, release, units: [fixture] });

it('accepts a good bundle', () => {
  const r = parseReleaseBundle(good(), 3);
  expect(r.ok).toBe(true);
  if (r.ok) expect(r.bundle.units[0]!.id).toBe(fixture.id);
});

it('accepts an empty release (every unit taken out of the app)', () => {
  expect(
    parseReleaseBundle(JSON.stringify({ schemaVersion: 1, release: 2, units: [] }), 2).ok,
  ).toBe(true);
});

it.each([
  ['cut-off download', good().slice(0, -20), 3, 'not valid JSON'],
  ['empty file', '', 3, 'not valid JSON'],
  ['wrong release number', good(2), 3, 'expected release 3'],
  ['newer format', JSON.stringify({ schemaVersion: 2, release: 3, units: [] }), 3, 'unsupported'],
  ['no units list', JSON.stringify({ schemaVersion: 1, release: 3 }), 3, 'units is not a list'],
  ['a JSON number', '42', 3, 'not an object'],
])('rejects a %s', (_name, text, expected, reason) => {
  const r = parseReleaseBundle(text, expected);
  expect(r.ok).toBe(false);
  if (!r.ok) expect(r.reason).toContain(reason);
});

it('rejects the whole bundle if any one unit is broken', () => {
  const broken = { ...fixture, lessons: [] };
  const r = parseReleaseBundle(
    JSON.stringify({ schemaVersion: 1, release: 1, units: [fixture, broken] }),
    1,
  );
  expect(r.ok).toBe(false);
  if (!r.ok) expect(r.reason).toMatch(/^unit 2:/);
});

it('finds lessons by ID', () => {
  const r = parseReleaseBundle(good(), 3);
  if (!r.ok) throw new Error('fixture should parse');
  expect(findLesson(r.bundle, fixture.lessons[0]!.id)?.index).toBe(0);
  expect(findLesson(r.bundle, 'nope-zzzz')).toBeNull();
  expect(findLesson(null, 'x')).toBeNull();
});
