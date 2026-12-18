'use client';

/** Form fields for the editor. Each shows its own problems underneath, in words. */
import type { ContentProblem } from '@scaffold/content-schema';
import { useEffect, useId, useState } from 'react';

export type Problems = ContentProblem[];

export function ProblemList({ problems }: { problems: Problems }) {
  if (problems.length === 0) return null;
  return (
    <ul className="field-problems">
      {problems.map((p, i) => (
        <li key={`${p.message}-${i}`}>{p.message}</li>
      ))}
    </ul>
  );
}

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

type TextProps = {
  label: string;
  value: string | undefined;
  onChange: (value: string) => void;
  problems?: Problems;
  max?: number;
  maxWords?: number;
  hint?: string;
  multiline?: boolean;
  optional?: boolean;
  /** Visually hide the label (it's still read out by screen readers). */
  hideLabel?: boolean;
  mono?: boolean;
};

export function TextField({
  label,
  value = '',
  onChange,
  problems = [],
  max,
  maxWords,
  hint,
  multiline,
  optional,
  hideLabel,
  mono,
}: TextProps) {
  const id = useId();
  const invalid = problems.length > 0;
  const counts = [
    max ? `${value.length}/${max} characters` : null,
    maxWords ? `${words(value)}/${maxWords} words` : null,
  ].filter(Boolean);
  const common = {
    id,
    value,
    'aria-invalid': invalid,
    'aria-describedby': `${id}-help`,
    className: `input${mono ? ' mono' : ''}${invalid ? ' input-invalid' : ''}`,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange(e.target.value),
  };
  return (
    <div className="field">
      <label htmlFor={id} className={hideLabel ? 'visually-hidden' : 'field-label'}>
        {label}
        {optional ? <span className="muted"> (optional)</span> : null}
      </label>
      {multiline ? <textarea rows={3} {...common} /> : <input {...common} />}
      <div id={`${id}-help`} className="field-help">
        {hint ? <span className="muted">{hint}</span> : null}
        {counts.length ? <span className="muted counts">{counts.join(' · ')}</span> : null}
        <ProblemList problems={problems} />
      </div>
    </div>
  );
}

/**
 * A number box. What's typed is kept as text (so "1." or "-" can be typed on
 * the way to a number), and the document only gets a value once it's a real
 * number. Empty means "not set".
 */
export function NumberField({
  label,
  value,
  onChange,
  problems = [],
  hint,
  optional,
}: {
  label: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  problems?: Problems;
  hint?: string;
  optional?: boolean;
}) {
  const id = useId();
  const [text, setText] = useState(value === undefined ? '' : String(value));
  // Follow outside changes (e.g. undo or a reload) without fighting the typing.
  useEffect(() => {
    setText((t) =>
      Number(t) === value && t.trim() !== '' ? t : value === undefined ? '' : String(value),
    );
  }, [value]);
  const notNumber = text.trim() !== '' && !Number.isFinite(Number(text));
  const all = notNumber
    ? [{ message: 'Type a number, like 150 or 0.15' } as ContentProblem]
    : problems;
  return (
    <div className="field">
      <label htmlFor={id} className="field-label">
        {label}
        {optional ? <span className="muted"> (optional)</span> : null}
      </label>
      <input
        id={id}
        inputMode="decimal"
        className={`input input-number${all.length ? ' input-invalid' : ''}`}
        aria-invalid={all.length > 0}
        aria-describedby={`${id}-help`}
        value={text}
        onChange={(e) => {
          const t = e.target.value;
          setText(t);
          const n = Number(t);
          onChange(t.trim() === '' || !Number.isFinite(n) ? undefined : n);
        }}
      />
      <div id={`${id}-help`} className="field-help">
        {hint ? <span className="muted">{hint}</span> : null}
        <ProblemList problems={all} />
      </div>
    </div>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <select
        id={id}
        className="input"
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function CheckboxField({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: string;
}) {
  return (
    <div className="field">
      <label className="checkbox">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        {label}
      </label>
      {hint ? <span className="muted field-help">{hint}</span> : null}
    </div>
  );
}

export const FORMAT_OPTIONS = [
  { value: 'dollars' as const, label: 'Dollars ($)' },
  { value: 'percent' as const, label: 'Percent (%)' },
  { value: 'number' as const, label: 'Plain number' },
];
