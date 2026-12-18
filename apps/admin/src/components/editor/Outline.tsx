'use client';

/** The unit's lessons and cards. Select to edit; reorder, copy, remove and add cards. */
import { ArrowDown, ArrowUp, Copy, Play, Plus, Trash } from '@phosphor-icons/react';
import { EXERCISE_TYPES, type ExerciseType } from '@scaffold/content-schema';
import { useState } from 'react';

import * as doc from '@/lib/editor/document';
import { TYPE_LABELS, type DraftExercise, type DraftUnit } from '@/lib/editor/document';

import type { Problems } from './fields';

export type Selection =
  { kind: 'unit' } | { kind: 'lesson'; li: number } | { kind: 'exercise'; li: number; ei: number };

/** A short label for a card in the outline. */
export function cardSummary(ex: DraftExercise): string {
  const text = [ex.title, ex.body, ex.prompt, ex.statement].find(
    (v): v is string => typeof v === 'string' && v.trim() !== '',
  );
  return text ? (text.length > 48 ? `${text.slice(0, 47)}…` : text) : '(empty)';
}

const fixCount = (n: number) => (n === 0 ? null : `${n} to fix`);

export function Outline({
  unit,
  problems,
  selection,
  onSelect,
  onChange,
  onPlay,
  canEdit,
}: {
  unit: DraftUnit;
  problems: Problems;
  selection: Selection;
  onSelect: (s: Selection) => void;
  onChange: (u: DraftUnit) => void;
  onPlay: (li: number) => void;
  canEdit: boolean;
}) {
  const [adding, setAdding] = useState<number | null>(null);
  const count = (prefix: (string | number)[]) => doc.problemsUnder(problems, prefix).length;
  const unitOwn = problems.filter((p) => p.path[0] !== 'lessons' || p.path.length <= 1).length;

  function addCard(li: number, type: ExerciseType) {
    const after = selection.kind === 'exercise' && selection.li === li ? selection.ei : undefined;
    const result = doc.addExercise(unit, li, type, after);
    onChange(result.unit);
    onSelect({ kind: 'exercise', li, ei: result.index });
    setAdding(null);
  }

  return (
    <nav className="outline" aria-label="Unit outline">
      <button
        className="outline-item outline-unit"
        aria-current={selection.kind === 'unit'}
        onClick={() => onSelect({ kind: 'unit' })}
      >
        Unit details
        {fixCount(unitOwn) ? <span className="fix">{fixCount(unitOwn)}</span> : null}
      </button>

      {unit.lessons.map((lesson, li) => {
        const lessonProblems = count(['lessons', li]);
        return (
          <section key={lesson.id} className="outline-lesson" aria-label={`Lesson ${li + 1}`}>
            <div className="outline-lesson-head">
              <button
                className="outline-item"
                aria-current={selection.kind === 'lesson' && selection.li === li}
                onClick={() => onSelect({ kind: 'lesson', li })}
              >
                <strong>
                  {li + 1}. {lesson.title || 'Untitled lesson'}
                </strong>
                {fixCount(lessonProblems) ? (
                  <span className="fix">{fixCount(lessonProblems)}</span>
                ) : null}
              </button>
              <button
                className="icon-button"
                aria-label={`Play lesson ${li + 1}`}
                title={
                  lessonProblems ? 'Fix the problems in this lesson to play it' : 'Play lesson'
                }
                disabled={lessonProblems > 0}
                onClick={() => onPlay(li)}
              >
                <Play weight="fill" aria-hidden />
              </button>
              {canEdit ? (
                <>
                  <button
                    className="icon-button"
                    aria-label={`Move lesson ${li + 1} up`}
                    disabled={li === 0}
                    onClick={() => {
                      onChange(doc.moveLesson(unit, li, li - 1));
                      onSelect({ kind: 'lesson', li: li - 1 });
                    }}
                  >
                    <ArrowUp weight="bold" aria-hidden />
                  </button>
                  <button
                    className="icon-button"
                    aria-label={`Move lesson ${li + 1} down`}
                    disabled={li === unit.lessons.length - 1}
                    onClick={() => {
                      onChange(doc.moveLesson(unit, li, li + 1));
                      onSelect({ kind: 'lesson', li: li + 1 });
                    }}
                  >
                    <ArrowDown weight="bold" aria-hidden />
                  </button>
                  <button
                    className="icon-button"
                    aria-label={`Remove lesson ${li + 1}`}
                    disabled={unit.lessons.length <= 1}
                    onClick={() => {
                      if (window.confirm(`Remove "${lesson.title}" and all its cards?`)) {
                        onChange(doc.removeLesson(unit, li));
                        onSelect({ kind: 'unit' });
                      }
                    }}
                  >
                    <Trash weight="bold" aria-hidden />
                  </button>
                </>
              ) : null}
            </div>

            <ol className="outline-cards">
              {lesson.exercises.map((ex, ei) => {
                const selected =
                  selection.kind === 'exercise' && selection.li === li && selection.ei === ei;
                const n = count(['lessons', li, 'exercises', ei]);
                return (
                  <li key={ex.id} className="outline-card">
                    <button
                      className="outline-item"
                      aria-current={selected}
                      onClick={() => onSelect({ kind: 'exercise', li, ei })}
                    >
                      <span className="card-type">{TYPE_LABELS[ex.type]}</span>
                      <span>{cardSummary(ex)}</span>
                      {fixCount(n) ? <span className="fix">{fixCount(n)}</span> : null}
                    </button>
                    {canEdit && selected ? (
                      <span className="row-buttons">
                        <button
                          className="icon-button"
                          aria-label="Move card up"
                          disabled={ei === 0}
                          onClick={() => {
                            onChange(doc.moveExercise(unit, li, ei, ei - 1));
                            onSelect({ kind: 'exercise', li, ei: ei - 1 });
                          }}
                        >
                          <ArrowUp weight="bold" aria-hidden />
                        </button>
                        <button
                          className="icon-button"
                          aria-label="Move card down"
                          disabled={ei === lesson.exercises.length - 1}
                          onClick={() => {
                            onChange(doc.moveExercise(unit, li, ei, ei + 1));
                            onSelect({ kind: 'exercise', li, ei: ei + 1 });
                          }}
                        >
                          <ArrowDown weight="bold" aria-hidden />
                        </button>
                        <button
                          className="icon-button"
                          aria-label="Copy card"
                          onClick={() => {
                            onChange(doc.duplicateExercise(unit, li, ei));
                            onSelect({ kind: 'exercise', li, ei: ei + 1 });
                          }}
                        >
                          <Copy weight="bold" aria-hidden />
                        </button>
                        <button
                          className="icon-button"
                          aria-label="Remove card"
                          disabled={lesson.exercises.length <= 1}
                          onClick={() => {
                            if (window.confirm('Remove this card?')) {
                              onChange(doc.removeExercise(unit, li, ei));
                              onSelect({ kind: 'lesson', li });
                            }
                          }}
                        >
                          <Trash weight="bold" aria-hidden />
                        </button>
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ol>

            {canEdit ? (
              adding === li ? (
                <div className="add-menu" role="group" aria-label="Choose a card type">
                  {EXERCISE_TYPES.map((type) => (
                    <button
                      key={type}
                      className="button secondary small"
                      onClick={() => addCard(li, type)}
                    >
                      {TYPE_LABELS[type]}
                    </button>
                  ))}
                  <button className="button link" onClick={() => setAdding(null)}>
                    Cancel
                  </button>
                </div>
              ) : (
                <button className="button secondary small" onClick={() => setAdding(li)}>
                  <Plus weight="bold" aria-hidden /> Add card
                </button>
              )
            ) : null}
          </section>
        );
      })}

      {canEdit ? (
        <button
          className="button secondary small"
          onClick={() => {
            const next = doc.addLesson(unit);
            onChange(next);
            onSelect({ kind: 'lesson', li: next.lessons.length - 1 });
          }}
        >
          <Plus weight="bold" aria-hidden /> Add lesson
        </button>
      ) : null}
    </nav>
  );
}
