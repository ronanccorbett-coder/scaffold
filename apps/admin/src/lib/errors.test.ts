import { fromDbError } from './errors';

it.each([
  ['40001', 'conflict'],
  ['42501', 'forbidden'],
  ['P0002', 'not_found'],
  ['22023', 'invalid'],
  ['XX000', 'error'],
  [undefined, 'error'],
])('%s → %s', (code, kind) => {
  expect(fromDbError({ code, message: 'm' }).kind).toBe(kind);
});

it('keeps the database wording for rules people can act on', () => {
  expect(fromDbError({ code: '22023', message: 'Say what needs changing' }).message).toBe(
    'Say what needs changing',
  );
  expect(
    fromDbError({ code: '42501', message: 'You need the author role to do this' }).message,
  ).toBe('You need the author role to do this');
});

it('never shows raw technical errors', () => {
  const r = fromDbError({ code: 'XX000', message: 'relation "x" does not exist' });
  expect(r.message).not.toContain('relation');
});
