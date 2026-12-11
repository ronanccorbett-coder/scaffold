/**
 * Safe formula evaluator for `calculator` exercises (prompt §5: "never eval").
 *
 * A formula is a tiny maths language, nothing more:
 *   numbers           1000, 0.15, 1_000 is NOT allowed (keep it plain)
 *   input names       price, hours  (must be declared by the exercise)
 *   operators         + - * / and brackets ( )
 *   functions         min(a, b, …), max(a, b, …), round(x), round(x, places), abs(x)
 *
 * There are no variables, loops, strings, property access or function calls other
 * than the four above, so a formula can't do anything except arithmetic.
 */

export type FormulaNode =
  | { kind: 'number'; value: number }
  | { kind: 'input'; name: string }
  | { kind: 'unary'; op: '-'; arg: FormulaNode }
  | { kind: 'binary'; op: '+' | '-' | '*' | '/'; left: FormulaNode; right: FormulaNode }
  | { kind: 'call'; fn: FormulaFunction; args: FormulaNode[] };

export const FORMULA_FUNCTIONS = ['min', 'max', 'round', 'abs'] as const;
export type FormulaFunction = (typeof FORMULA_FUNCTIONS)[number];

export class FormulaError extends Error {}

const MAX_LENGTH = 300;

type Token =
  | { t: 'num'; v: number }
  | { t: 'id'; v: string }
  | { t: 'op'; v: '+' | '-' | '*' | '/' | '(' | ')' | ',' };

function tokenize(src: string): Token[] {
  if (src.length > MAX_LENGTH)
    throw new FormulaError(`Formula is longer than ${MAX_LENGTH} characters`);
  const tokens: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src.charAt(i);
    if (ch === ' ' || ch === '\t' || ch === '\n') {
      i++;
    } else if (/[0-9.]/.test(ch)) {
      const m = /^(?:\d+(?:\.\d+)?|\.\d+)/.exec(src.slice(i));
      if (!m) throw new FormulaError(`Bad number at position ${i + 1}`);
      tokens.push({ t: 'num', v: Number(m[0]) });
      i += m[0].length;
    } else if (/[a-z_]/i.test(ch)) {
      const m = /^[a-z_][a-z0-9_]*/i.exec(src.slice(i));
      tokens.push({ t: 'id', v: m![0] });
      i += m![0].length;
    } else if ('+-*/(),'.includes(ch)) {
      tokens.push({ t: 'op', v: ch as '+' });
      i++;
    } else {
      throw new FormulaError(`"${ch}" isn't allowed in a formula`);
    }
  }
  return tokens;
}

/** Parses a formula. Throws FormulaError with a plain-English message if it's not valid. */
export function parseFormula(src: string): FormulaNode {
  const tokens = tokenize(src);
  let pos = 0;
  const peek = () => tokens[pos];
  const isOp = (v: string) => {
    const tok = peek();
    return tok?.t === 'op' && tok.v === v;
  };
  const expectOp = (v: string) => {
    if (!isOp(v)) throw new FormulaError(`Expected "${v}"`);
    pos++;
  };

  function expression(): FormulaNode {
    let node = term();
    while (isOp('+') || isOp('-')) {
      const op = (tokens[pos++] as { v: '+' | '-' }).v;
      node = { kind: 'binary', op, left: node, right: term() };
    }
    return node;
  }
  function term(): FormulaNode {
    let node = unary();
    while (isOp('*') || isOp('/')) {
      const op = (tokens[pos++] as { v: '*' | '/' }).v;
      node = { kind: 'binary', op, left: node, right: unary() };
    }
    return node;
  }
  function unary(): FormulaNode {
    if (isOp('-')) {
      pos++;
      return { kind: 'unary', op: '-', arg: unary() };
    }
    return primary();
  }
  function primary(): FormulaNode {
    const tok = peek();
    if (!tok) throw new FormulaError('Formula ends too early');
    if (tok.t === 'num') {
      pos++;
      return { kind: 'number', value: tok.v };
    }
    if (tok.t === 'id') {
      pos++;
      if (isOp('(')) {
        if (!(FORMULA_FUNCTIONS as readonly string[]).includes(tok.v)) {
          throw new FormulaError(`"${tok.v}" isn't a known function (use min, max, round or abs)`);
        }
        pos++;
        const args: FormulaNode[] = [];
        if (!isOp(')')) {
          args.push(expression());
          while (isOp(',')) {
            pos++;
            args.push(expression());
          }
        }
        expectOp(')');
        return {
          kind: 'call',
          fn: tok.v as FormulaFunction,
          args: checkArity(tok.v as FormulaFunction, args),
        };
      }
      return { kind: 'input', name: tok.v };
    }
    if (tok.v === '(') {
      pos++;
      const inner = expression();
      expectOp(')');
      return inner;
    }
    throw new FormulaError(`Unexpected "${tok.v}"`);
  }

  const tree = expression();
  if (pos < tokens.length) throw new FormulaError(`Unexpected "${String(tokens[pos]!.v)}"`);
  return tree;
}

function checkArity(fn: FormulaFunction, args: FormulaNode[]): FormulaNode[] {
  const ok =
    fn === 'min' || fn === 'max'
      ? args.length >= 2
      : fn === 'round'
        ? args.length === 1 || args.length === 2
        : args.length === 1;
  if (!ok) throw new FormulaError(`${fn}() has the wrong number of values`);
  return args;
}

/** Every input name a formula uses, so the schema can check each one is declared. */
export function formulaInputs(node: FormulaNode): Set<string> {
  const names = new Set<string>();
  const walk = (n: FormulaNode): void => {
    if (n.kind === 'input') names.add(n.name);
    else if (n.kind === 'unary') walk(n.arg);
    else if (n.kind === 'binary') {
      walk(n.left);
      walk(n.right);
    } else if (n.kind === 'call') n.args.forEach(walk);
  };
  walk(node);
  return names;
}

/** Works out a parsed formula. Returns null if the answer isn't a real number (e.g. ÷ 0). */
export function evaluateFormula(node: FormulaNode, inputs: Record<string, number>): number | null {
  const ev = (n: FormulaNode): number => {
    switch (n.kind) {
      case 'number':
        return n.value;
      case 'input': {
        const v = inputs[n.name];
        if (v === undefined) throw new FormulaError(`No value for "${n.name}"`);
        return v;
      }
      case 'unary':
        return -ev(n.arg);
      case 'binary': {
        const l = ev(n.left);
        const r = ev(n.right);
        if (n.op === '+') return l + r;
        if (n.op === '-') return l - r;
        if (n.op === '*') return l * r;
        return l / r;
      }
      case 'call': {
        const vals = n.args.map(ev);
        if (n.fn === 'min') return Math.min(...vals);
        if (n.fn === 'max') return Math.max(...vals);
        if (n.fn === 'abs') return Math.abs(vals[0]!);
        const places = vals[1] ?? 0;
        const f = 10 ** places;
        return Math.round(vals[0]! * f) / f;
      }
    }
  };
  const result = ev(node);
  return Number.isFinite(result) ? result : null;
}
