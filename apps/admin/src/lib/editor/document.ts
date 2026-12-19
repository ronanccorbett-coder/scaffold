/**
 * Editing a unit document: card templates and the add / move / duplicate /
 * remove operations the editor uses. Every function returns a NEW document
 * (the old one is never changed), which keeps React updates and undo simple.
 *
 * Drafts are allowed to be incomplete (empty text, missing answers). The
 * schema in @scaffold/content-schema reports what's still missing, and a unit
 * can't be sent for review until there are no problems.
 */
import { newContentId, SCHEMA_VERSION, slugify, type ExerciseType } from '@scaffold/content-schema';

/** A unit being edited: the same shape as the schema, but any field may be unfinished. */
export type DraftExercise = { id: string; type: ExerciseType } & Record<string, unknown>;
export type DraftLesson = { id: string; title: string; exercises: DraftExercise[] } & Record<
  string,
  unknown
>;
export type DraftUnit = {
  schemaVersion: number;
  id: string;
  course: string;
  title: string;
  summary?: string;
  factsAsOf: string;
  lessons: DraftLesson[];
};

export const TYPE_LABELS: Record<ExerciseType, string> = {
  info_card: 'Teaching card',
  multiple_choice: 'Multiple choice',
  true_false: 'True or false',
  number_input: 'Type a number',
  match_pairs: 'Match pairs',
  order_steps: 'Put in order',
  calculator: 'Calculator',
  fill_blank: 'Fill the gap',
  select_all: 'Select all that apply',
  sort_buckets: 'Sort into two groups',
};

/** Every ID already used in the unit, so new ones never clash. */
export function usedIds(unit: DraftUnit): Set<string> {
  const ids = new Set([unit.id]);
  for (const l of unit.lessons) {
    ids.add(l.id);
    for (const e of l.exercises) ids.add(e.id);
  }
  return ids;
}

export function uniqueId(base: string, taken: Set<string>, random: () => number = Math.random) {
  for (;;) {
    const id = newContentId(base, random);
    if (!taken.has(id)) return id;
  }
}

/** A blank card of each type. Answers that must be chosen on purpose are left unset. */
export function blankExercise(type: ExerciseType, id: string): DraftExercise {
  switch (type) {
    case 'info_card':
      return { id, type, body: '' };
    case 'multiple_choice':
      return {
        id,
        type,
        prompt: '',
        options: ['', ''],
        answer: 0,
        lockOrder: false,
        explanation: '',
      };
    case 'true_false':
      return { id, type, statement: '', answer: true, explanation: '' };
    case 'number_input':
      // No answer on purpose: a default of 0 could ship by mistake.
      return { id, type, prompt: '', tolerance: 0, format: 'dollars', explanation: '' };
    case 'match_pairs':
      return {
        id,
        type,
        prompt: '',
        pairs: [0, 1, 2].map(() => ({ left: '', right: '' })),
        explanation: '',
      };
    case 'order_steps':
      return { id, type, prompt: '', steps: ['', '', ''], explanation: '' };
    case 'calculator':
      return {
        id,
        type,
        prompt: '',
        inputs: [{ name: 'amount', label: '', format: 'dollars' }],
        formula: '',
        resultLabel: '',
        resultFormat: 'dollars',
      };
    case 'fill_blank':
      return { id, type, sentence: '', options: ['', ''], answer: 0, explanation: '' };
    case 'select_all':
      // No right answers ticked on purpose: the author must choose.
      return { id, type, prompt: '', options: ['', '', ''], answers: [], explanation: '' };
    case 'sort_buckets':
      return {
        id,
        type,
        prompt: '',
        buckets: ['', ''],
        items: [
          { text: '', bucket: 0 },
          { text: '', bucket: 1 },
          { text: '', bucket: 0 },
        ],
        explanation: '',
      };
  }
}

/** A new unit with one lesson and one empty teaching card, ready to edit. */
export function newUnit(
  title: string,
  course: string,
  today: string,
  random: () => number = Math.random,
): DraftUnit {
  const unitId = newContentId(title, random);
  const taken = new Set([unitId]);
  const lessonId = uniqueId('lesson-1', taken, random);
  taken.add(lessonId);
  return {
    schemaVersion: SCHEMA_VERSION,
    id: unitId,
    course: slugify(course),
    title: title.trim(),
    factsAsOf: today,
    lessons: [
      {
        id: lessonId,
        title: 'Lesson 1',
        exercises: [blankExercise('info_card', uniqueId('info-card', taken, random))],
      },
    ],
  };
}

// ── Small helpers ──────────────────────────────────────────────────

function move<T>(list: T[], from: number, to: number): T[] {
  if (from < 0 || from >= list.length || to < 0 || to >= list.length || from === to) return list;
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item as T);
  return copy;
}

function withLesson(
  unit: DraftUnit,
  li: number,
  change: (lesson: DraftLesson) => DraftLesson,
): DraftUnit {
  const lesson = unit.lessons[li];
  if (!lesson) return unit;
  const changed = change(lesson);
  if (changed === lesson) return unit; // nothing happened, so keep the same object
  return { ...unit, lessons: unit.lessons.map((l, i) => (i === li ? changed : l)) };
}

// ── Unit and lessons ───────────────────────────────────────────────

export function updateUnit(unit: DraftUnit, patch: Partial<Omit<DraftUnit, 'lessons'>>): DraftUnit {
  const next = { ...unit, ...patch };
  // Optional text that's been cleared is removed, so it doesn't count as "too short".
  if (next.summary !== undefined && next.summary.trim() === '') delete next.summary;
  return next;
}

export function addLesson(unit: DraftUnit, random: () => number = Math.random): DraftUnit {
  const taken = usedIds(unit);
  const n = unit.lessons.length + 1;
  const lessonId = uniqueId(`lesson-${n}`, taken, random);
  taken.add(lessonId);
  const lesson: DraftLesson = {
    id: lessonId,
    title: `Lesson ${n}`,
    exercises: [blankExercise('info_card', uniqueId('info-card', taken, random))],
  };
  return { ...unit, lessons: [...unit.lessons, lesson] };
}

export function renameLesson(unit: DraftUnit, li: number, title: string): DraftUnit {
  return withLesson(unit, li, (l) => ({ ...l, title }));
}

export function moveLesson(unit: DraftUnit, from: number, to: number): DraftUnit {
  const lessons = move(unit.lessons, from, to);
  return lessons === unit.lessons ? unit : { ...unit, lessons };
}

/** A unit always keeps at least one lesson. */
export function removeLesson(unit: DraftUnit, li: number): DraftUnit {
  if (unit.lessons.length <= 1) return unit;
  return { ...unit, lessons: unit.lessons.filter((_, i) => i !== li) };
}

// ── Exercises ──────────────────────────────────────────────────────

/** Adds a blank card after position `after` (or at the end). Returns the new card's index too. */
export function addExercise(
  unit: DraftUnit,
  li: number,
  type: ExerciseType,
  after?: number,
  random: () => number = Math.random,
): { unit: DraftUnit; index: number } {
  const lesson = unit.lessons[li];
  if (!lesson) return { unit, index: -1 };
  const at = after === undefined ? lesson.exercises.length : after + 1;
  const ex = blankExercise(type, uniqueId(type.replace('_', '-'), usedIds(unit), random));
  const next = withLesson(unit, li, (l) => {
    const exercises = [...l.exercises];
    exercises.splice(at, 0, ex);
    return { ...l, exercises };
  });
  return { unit: next, index: at };
}

export function updateExercise(
  unit: DraftUnit,
  li: number,
  ei: number,
  patch: Record<string, unknown>,
): DraftUnit {
  return withLesson(unit, li, (l) => ({
    ...l,
    exercises: l.exercises.map((e, i) => {
      if (i !== ei) return e;
      const next: DraftExercise = { ...e, ...patch, id: e.id, type: e.type };
      // A value set to undefined means "not filled in": remove the key entirely.
      for (const k of Object.keys(next)) if (next[k] === undefined) delete next[k];
      return next;
    }),
  }));
}

export function moveExercise(unit: DraftUnit, li: number, from: number, to: number): DraftUnit {
  return withLesson(unit, li, (l) => {
    const exercises = move(l.exercises, from, to);
    return exercises === l.exercises ? l : { ...l, exercises };
  });
}

/** Copies a card (with a new ID, so progress is never confused between them). */
export function duplicateExercise(
  unit: DraftUnit,
  li: number,
  ei: number,
  random: () => number = Math.random,
): DraftUnit {
  const ex = unit.lessons[li]?.exercises[ei];
  if (!ex) return unit;
  const copy = {
    ...(JSON.parse(JSON.stringify(ex)) as DraftExercise), // drafts are plain JSON
    id: uniqueId(ex.type.replace('_', '-'), usedIds(unit), random),
  };
  return withLesson(unit, li, (l) => {
    const exercises = [...l.exercises];
    exercises.splice(ei + 1, 0, copy);
    return { ...l, exercises };
  });
}

/** A lesson always keeps at least one card. */
export function removeExercise(unit: DraftUnit, li: number, ei: number): DraftUnit {
  return withLesson(unit, li, (l) =>
    l.exercises.length <= 1 || !l.exercises[ei]
      ? l
      : { ...l, exercises: l.exercises.filter((_, i) => i !== ei) },
  );
}

/** Problems whose path starts with `prefix` (e.g. everything inside Lesson 2, Exercise 3). */
export function problemsUnder<T extends { path: (string | number)[] }>(
  problems: T[],
  prefix: (string | number)[],
): T[] {
  return problems.filter((p) => prefix.every((part, i) => p.path[i] === part));
}
