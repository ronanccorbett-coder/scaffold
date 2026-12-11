/**
 * Plain-English validation for authors, used by the CLI and the admin panel.
 */
import type { z } from 'zod';

import { Unit } from './schema';

export type ContentProblem = {
  /** Where the problem is, written for people, e.g. "Lesson 1 › Exercise 3 › explanation". */
  where: string;
  /** The raw path, e.g. ["lessons", 0, "exercises", 2, "explanation"], for editors to highlight. */
  path: (string | number)[];
  message: string;
};

export type ValidationResult =
  { ok: true; unit: Unit; problems: [] } | { ok: false; unit: null; problems: ContentProblem[] };

/** Validates a unit (already parsed from YAML or JSON). Never throws. */
export function validateUnit(input: unknown): ValidationResult {
  const result = Unit.safeParse(input);
  if (result.success) return { ok: true, unit: result.data, problems: [] };
  return { ok: false, unit: null, problems: result.error.issues.map(toProblem) };
}

function toProblem(issue: z.core.$ZodIssue): ContentProblem {
  const path = issue.path.filter((p): p is string | number => typeof p !== 'symbol');
  return { path, where: describePath(path), message: friendly(issue) };
}

function friendly(issue: z.core.$ZodIssue): string {
  if (issue.code === 'invalid_type' && issue.input === undefined) return 'Required';
  if (issue.path[issue.path.length - 1] === 'type') {
    return 'Unknown exercise type. Use one of: info_card, multiple_choice, true_false, number_input, match_pairs, order_steps, calculator';
  }
  return issue.message;
}

/** ["lessons", 0, "exercises", 2, "explanation"] → "Lesson 1 › Exercise 3 › explanation" */
export function describePath(path: (string | number)[]): string {
  const parts: string[] = [];
  for (let i = 0; i < path.length; i++) {
    const key = path[i];
    const next = path[i + 1];
    if ((key === 'lessons' || key === 'exercises') && typeof next === 'number') {
      parts.push(`${key === 'lessons' ? 'Lesson' : 'Exercise'} ${next + 1}`);
      i++;
    } else if (typeof key === 'number') {
      parts.push(`item ${key + 1}`);
    } else if (key !== undefined) {
      parts.push(key);
    }
  }
  return parts.length ? parts.join(' › ') : 'Unit';
}
