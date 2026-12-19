import { shuffled } from './shuffle';

it('is repeatable for the same seed', () => {
  expect(shuffled([1, 2, 3, 4, 5], 'a')).toEqual(shuffled([1, 2, 3, 4, 5], 'a'));
});

it('keeps every item exactly once', () => {
  for (const seed of ['a', 'b', 'c', 'd']) {
    expect([...shuffled([1, 2, 3, 4, 5, 6], seed)].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  }
});

it('never returns the original order for 2+ items', () => {
  for (let i = 0; i < 300; i++) {
    expect(shuffled(['x', 'y'], `seed-${i}`)).toEqual(['y', 'x']);
    expect(shuffled([1, 2, 3], `seed-${i}`)).not.toEqual([1, 2, 3]);
  }
});

it('copes with 0 or 1 items and never changes the input', () => {
  expect(shuffled([], 'a')).toEqual([]);
  expect(shuffled([1], 'a')).toEqual([1]);
  const input = [1, 2, 3];
  shuffled(input, 'a');
  expect(input).toEqual([1, 2, 3]);
});
