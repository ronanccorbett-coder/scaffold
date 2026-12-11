import { evaluateFormula, FormulaError, formulaInputs, parseFormula } from './formula';

const run = (src: string, inputs: Record<string, number> = {}) =>
  evaluateFormula(parseFormula(src), inputs);

describe('safe formula evaluator', () => {
  it('does arithmetic with the usual order of operations', () => {
    expect(run('1 + 2 * 3')).toBe(7);
    expect(run('(1 + 2) * 3')).toBe(9);
    expect(run('10 / 4')).toBe(2.5);
    expect(run('-5 + 2')).toBe(-3);
    expect(run('.5 * 4')).toBe(2);
  });

  it('uses the exercise inputs', () => {
    expect(run('price * 0.15', { price: 1000 })).toBe(150);
    expect(run('price * 3 / 23', { price: 115 })).toBe(15);
  });

  it('supports min, max, round and abs', () => {
    expect(run('min(a, b, 3)', { a: 5, b: 4 })).toBe(3);
    expect(run('max(a, 0)', { a: -2 })).toBe(0);
    expect(run('round(2.345, 2)')).toBe(2.35);
    expect(run('round(2.5)')).toBe(3);
    expect(run('abs(0 - 7)')).toBe(7);
  });

  it('returns null instead of Infinity or NaN', () => {
    expect(run('1 / 0')).toBeNull();
    expect(run('0 / 0')).toBeNull();
  });

  it('lists the inputs a formula uses', () => {
    expect([...formulaInputs(parseFormula('round(hours * rate + extra, 2)'))].sort()).toEqual([
      'extra',
      'hours',
      'rate',
    ]);
  });

  it.each([
    ['constructor.constructor("x")()', /"\." isn't allowed|Bad number/],
    ['eval(1)', /isn't a known function/],
    ['process', null],
    ['a[0]', /"\[" isn't allowed/],
    ['"text"', /isn't allowed/],
    ['1 +', /ends too early/],
    ['(1 + 2', /Expected "\)"/],
    ['1 2', /Unexpected/],
    ['round()', /wrong number/],
    ['min(1)', /wrong number/],
    ['2 ** 3', /Unexpected/],
    ['x => 1', /isn't allowed/],
  ])('rejects or contains %s', (src, message) => {
    if (message === null) {
      // A bare name parses as an input; it only works if the exercise declares it.
      expect(() => run(src)).toThrow(/No value for "process"/);
    } else {
      expect(() => parseFormula(src)).toThrow(message);
    }
  });

  it('rejects very long formulas', () => {
    expect(() => parseFormula('1+'.repeat(200) + '1')).toThrow(FormulaError);
  });
});
