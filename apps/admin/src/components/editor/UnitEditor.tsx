'use client';

/**
 * The unit editor: outline (left), the selected item's form (middle) and a
 * phone preview (right). Changes stay in the browser until Save. Save sends
 * the version you started from, so the database refuses to overwrite someone
 * else's newer save (see save_unit in the content migration).
 */
import {
  Exercise as ExerciseSchema,
  Lesson as LessonSchema,
  validateUnit,
  type Lesson,
} from '@scaffold/content-schema';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState, useTransition } from 'react';

import { saveUnit } from '@/app/(admin)/units/actions';
import { ExerciseStep } from '@/components/player/ExerciseStep';
import { LessonPlayer } from '@/components/player/LessonPlayer';
import { PhoneFrame } from '@/components/player/PhoneFrame';
import * as doc from '@/lib/editor/document';
import type { DraftUnit } from '@/lib/editor/document';

import { ExerciseForm } from './ExerciseForm';
import { TextField, type Problems } from './fields';
import { Outline, type Selection } from './Outline';

type Status = 'draft' | 'in_review' | 'approved';

const STATUS_LABEL: Record<Status, string> = {
  draft: 'Draft',
  in_review: 'In review',
  approved: 'Approved',
};

type Props = {
  initialDoc: DraftUnit;
  initialHash: string;
  status: Status;
  live: boolean;
  canEdit: boolean;
};

export function UnitEditor({
  initialDoc,
  initialHash,
  status: initialStatus,
  live,
  canEdit,
}: Props) {
  const router = useRouter();
  const [unit, setUnit] = useState(initialDoc);
  const [saved, setSaved] = useState({ doc: initialDoc, hash: initialHash });
  const [status, setStatus] = useState(initialStatus);
  const [selection, setSelection] = useState<Selection>({ kind: 'unit' });
  const [message, setMessage] = useState<{
    tone: 'error' | 'ok';
    text: string;
    conflict?: boolean;
  } | null>(null);
  const [playing, setPlaying] = useState<Lesson | null>(null);
  const [saving, startSaving] = useTransition();

  const dirty = useMemo(
    () => JSON.stringify(unit) !== JSON.stringify(saved.doc),
    [unit, saved.doc],
  );
  const problems = useMemo(() => validateUnit(unit).problems, [unit]);

  const save = useCallback(() => {
    if (!canEdit || !dirty || saving) return;
    const sending = unit;
    startSaving(async () => {
      const result = await saveUnit(sending, saved.hash);
      if (result.ok) {
        setSaved({ doc: sending, hash: result.value });
        if (result.value !== saved.hash) setStatus('draft');
        setMessage({ tone: 'ok', text: 'Saved.' });
      } else {
        setMessage({ tone: 'error', text: result.message, conflict: result.kind === 'conflict' });
      }
    });
  }, [canEdit, dirty, saving, unit, saved.hash]);

  // Cmd/Ctrl+S saves; leaving with unsaved changes asks first.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        save();
      }
    };
    const onLeave = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('beforeunload', onLeave);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('beforeunload', onLeave);
    };
  }, [save, dirty]);

  const edit = (next: DraftUnit) => {
    setUnit(next);
    if (message?.tone === 'ok') setMessage(null);
  };

  return (
    <div className="editor">
      <div className="editor-bar">
        <div>
          <Link href="/" className="muted">
            ← Units
          </Link>
          <h1 className="editor-title">{unit.title || 'Untitled unit'}</h1>
          <span className={`pill pill-${status}`}>{STATUS_LABEL[status]}</span>{' '}
          <span className="muted">{live ? 'In the app' : 'Not in the app'}</span>
        </div>
        <div className="editor-actions">
          <span className="muted" aria-live="polite">
            {problems.length === 0
              ? 'No problems'
              : `${problems.length} ${problems.length === 1 ? 'thing' : 'things'} to fix`}
            {' · '}
            {saving ? 'Saving…' : dirty ? 'Unsaved changes' : 'All changes saved'}
          </span>
          {canEdit ? (
            <button className="button primary" onClick={save} disabled={!dirty || saving}>
              Save
            </button>
          ) : null}
        </div>
      </div>

      {!canEdit ? (
        <p className="notice">You can look, but only authors can edit units.</p>
      ) : status !== 'draft' ? (
        <p className="notice">
          This unit is {STATUS_LABEL[status].toLowerCase()}. Saving a change sends it back to draft,
          and it needs reviewing again. Until then, the app keeps the last approved copy.
        </p>
      ) : null}
      {message ? (
        <div
          role={message.tone === 'error' ? 'alert' : 'status'}
          className={message.tone === 'error' ? 'error' : 'ok'}
        >
          {message.text}
          {message.conflict ? (
            <>
              {' '}
              <button
                className="button link"
                onClick={() => {
                  if (
                    window.confirm(
                      'Reload the latest version? Your unsaved changes here will be lost.',
                    )
                  ) {
                    router.refresh();
                  }
                }}
              >
                Reload the latest version
              </button>
            </>
          ) : null}
        </div>
      ) : null}

      <div className="editor-grid">
        <Outline
          unit={unit}
          problems={problems}
          selection={selection}
          onSelect={setSelection}
          onChange={edit}
          canEdit={canEdit}
          onPlay={(li) => {
            const parsed = LessonSchema.safeParse(unit.lessons[li]);
            if (parsed.success) setPlaying(parsed.data);
          }}
        />

        <fieldset className="editor-form" disabled={!canEdit}>
          <SelectedForm unit={unit} selection={selection} problems={problems} onChange={edit} />
        </fieldset>

        <Preview unit={unit} selection={selection} problems={problems} />
      </div>

      {playing ? (
        <div
          className="overlay"
          role="dialog"
          aria-modal="true"
          aria-label={`Playing ${playing.title}`}
        >
          <PhoneFrame label="Lesson preview">
            <LessonPlayer lesson={playing} onClose={() => setPlaying(null)} />
          </PhoneFrame>
        </div>
      ) : null}
    </div>
  );
}

function relative(problems: Problems, prefix: (string | number)[]): Problems {
  return doc
    .problemsUnder(problems, prefix)
    .map((p) => ({ ...p, path: p.path.slice(prefix.length) }));
}

function SelectedForm({
  unit,
  selection,
  problems,
  onChange,
}: {
  unit: DraftUnit;
  selection: Selection;
  problems: Problems;
  onChange: (u: DraftUnit) => void;
}) {
  if (selection.kind === 'exercise') {
    const ex = unit.lessons[selection.li]?.exercises[selection.ei];
    if (!ex) return null;
    return (
      <ExerciseForm
        key={ex.id}
        exercise={ex}
        problems={relative(problems, ['lessons', selection.li, 'exercises', selection.ei])}
        onChange={(patch) => onChange(doc.updateExercise(unit, selection.li, selection.ei, patch))}
      />
    );
  }
  if (selection.kind === 'lesson') {
    const lesson = unit.lessons[selection.li];
    if (!lesson) return null;
    const own = relative(problems, ['lessons', selection.li]).filter(
      (p) => p.path[0] !== 'exercises',
    );
    return (
      <div className="form">
        <h2>Lesson {selection.li + 1}</h2>
        <p className="muted mono small">ID: {lesson.id}</p>
        <TextField
          label="Lesson title"
          max={60}
          value={lesson.title}
          problems={own}
          onChange={(t) => onChange(doc.renameLesson(unit, selection.li, t))}
        />
        <p className="muted">
          Lessons take 2–3 minutes: usually 1–2 teaching cards and 5–8 questions. Pick a card on the
          left to edit it.
        </p>
      </div>
    );
  }
  const at = (key: string) => problems.filter((p) => p.path[0] === key);
  return (
    <div className="form">
      <h2>Unit details</h2>
      <p className="muted mono small">
        ID: {unit.id} (never changes, so learners keep their progress)
      </p>
      <TextField
        label="Title"
        max={60}
        value={unit.title}
        problems={at('title')}
        onChange={(title) => onChange(doc.updateUnit(unit, { title }))}
      />
      <TextField
        label="Summary"
        optional
        multiline
        max={160}
        hint="One line on what this unit covers."
        value={unit.summary}
        problems={at('summary')}
        onChange={(summary) => onChange(doc.updateUnit(unit, { summary }))}
      />
      <TextField
        label="Course"
        mono
        hint="Units in the same course appear together. Lowercase words and dashes."
        value={unit.course}
        problems={at('course')}
        onChange={(course) => onChange(doc.updateUnit(unit, { course }))}
      />
      <TextField
        label="Facts checked on"
        hint="The date the rates, thresholds and rules in this unit were last checked (YYYY-MM-DD). Approval lasts 12 months."
        value={unit.factsAsOf}
        problems={at('factsAsOf')}
        onChange={(factsAsOf) => onChange(doc.updateUnit(unit, { factsAsOf }))}
      />
      {problems.length > 0 ? (
        <div className="card">
          <h3>Still to fix before review</h3>
          <ul>
            {problems.map((p, i) => (
              <li key={i}>
                <strong>{p.where}:</strong> {p.message}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function Preview({
  unit,
  selection,
  problems,
}: {
  unit: DraftUnit;
  selection: Selection;
  problems: Problems;
}) {
  const [round, setRound] = useState(0);
  if (selection.kind !== 'exercise') {
    return (
      <aside className="preview">
        <PhoneFrame label="Card preview">
          <p className="preview-empty">Pick a card to preview it here.</p>
        </PhoneFrame>
      </aside>
    );
  }
  const draft = unit.lessons[selection.li]?.exercises[selection.ei];
  const parsed = ExerciseSchema.safeParse(draft);
  const own = doc.problemsUnder(problems, ['lessons', selection.li, 'exercises', selection.ei]);
  return (
    <aside className="preview">
      <PhoneFrame label="Card preview">
        {parsed.success ? (
          <ExerciseStep
            // Any edit restarts the preview, so it never shows a stale answer.
            key={`${JSON.stringify(parsed.data)}:${round}`}
            exercise={parsed.data}
            seed={String(round)}
            onContinue={() => setRound((r) => r + 1)}
          />
        ) : (
          <p className="preview-empty">
            Finish this card to preview it ({own.length || 'some'}{' '}
            {own.length === 1 ? 'thing' : 'things'} to fix).
          </p>
        )}
      </PhoneFrame>
      <p className="muted small">
        A close preview of the app, not pixel-perfect. Marking uses the app&apos;s exact rules.
      </p>
    </aside>
  );
}
