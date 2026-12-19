'use client';

/** The form for one card. `problems` have paths relative to the card, e.g. ["options", 1]. */
import { ArrowDown, ArrowUp, Plus, Trash } from '@phosphor-icons/react';
import { CALCULATOR_DISCLAIMER } from '@scaffold/content-schema';

import { TYPE_LABELS, type DraftExercise } from '@/lib/editor/document';

import {
  CheckboxField,
  FORMAT_OPTIONS,
  NumberField,
  ProblemList,
  SelectField,
  TextField,
  type Problems,
} from './fields';

type Props = {
  exercise: DraftExercise;
  problems: Problems;
  onChange: (patch: Record<string, unknown>) => void;
};

/** Problems at or under a path inside the card. */
function under(problems: Problems, ...rel: (string | number)[]) {
  return problems.filter((p) => rel.every((part, i) => p.path[i] === part));
}
/** Problems exactly at a path (e.g. a list as a whole, not its items). */
function exactly(problems: Problems, ...rel: (string | number)[]) {
  return problems.filter(
    (p) => p.path.length === rel.length && rel.every((part, i) => p.path[i] === part),
  );
}

const str = (v: unknown) => (typeof v === 'string' ? v : '');
const num = (v: unknown) => (typeof v === 'number' ? v : undefined);
const list = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);

function swap<T>(items: T[], i: number, j: number): T[] {
  if (j < 0 || j >= items.length) return items;
  const copy = [...items];
  [copy[i], copy[j]] = [copy[j] as T, copy[i] as T];
  return copy;
}

function RowButtons({
  index,
  count,
  min,
  onMove,
  onRemove,
  noun,
}: {
  index: number;
  count: number;
  min: number;
  onMove?: (to: number) => void;
  onRemove: () => void;
  noun: string;
}) {
  return (
    <span className="row-buttons">
      {onMove ? (
        <>
          <button
            type="button"
            className="icon-button"
            aria-label={`Move ${noun} ${index + 1} up`}
            disabled={index === 0}
            onClick={() => onMove(index - 1)}
          >
            <ArrowUp weight="bold" aria-hidden />
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label={`Move ${noun} ${index + 1} down`}
            disabled={index === count - 1}
            onClick={() => onMove(index + 1)}
          >
            <ArrowDown weight="bold" aria-hidden />
          </button>
        </>
      ) : null}
      <button
        type="button"
        className="icon-button"
        aria-label={`Remove ${noun} ${index + 1}`}
        disabled={count <= min}
        onClick={onRemove}
      >
        <Trash weight="bold" aria-hidden />
      </button>
    </span>
  );
}

function AddButton({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button type="button" className="button secondary small" onClick={onClick} disabled={disabled}>
      <Plus weight="bold" aria-hidden /> {label}
    </button>
  );
}

function Explanation({ exercise, problems, onChange }: Props) {
  return (
    <TextField
      label="Explanation"
      hint="Shown when someone gets it wrong. One or two sentences on why the answer is right."
      multiline
      max={300}
      value={str(exercise.explanation)}
      problems={under(problems, 'explanation')}
      onChange={(explanation) => onChange({ explanation })}
    />
  );
}

export function ExerciseForm(props: Props) {
  const { exercise, problems, onChange } = props;
  return (
    <div className="form">
      <h2>{TYPE_LABELS[exercise.type]}</h2>
      <p className="muted mono small">ID: {exercise.id}</p>
      <ProblemList problems={exactly(problems)} />
      {(() => {
        switch (exercise.type) {
          case 'info_card':
            return (
              <>
                <TextField
                  label="Heading"
                  optional
                  max={60}
                  value={str(exercise.title)}
                  problems={under(problems, 'title')}
                  onChange={(t) => onChange({ title: t.trim() === '' ? undefined : t })}
                />
                <TextField
                  label="Teaching text"
                  hint="Introduce one idea. Plain words, no jargon without explaining it."
                  multiline
                  maxWords={40}
                  value={str(exercise.body)}
                  problems={under(problems, 'body')}
                  onChange={(body) => onChange({ body })}
                />
              </>
            );

          case 'multiple_choice': {
            const options = list<string>(exercise.options);
            const answer = num(exercise.answer) ?? 0;
            return (
              <>
                <TextField
                  label="Question"
                  max={160}
                  value={str(exercise.prompt)}
                  problems={under(problems, 'prompt')}
                  onChange={(prompt) => onChange({ prompt })}
                />
                <fieldset className="field">
                  <legend className="field-label">Options (pick the right one)</legend>
                  <ProblemList
                    problems={[...exactly(problems, 'options'), ...under(problems, 'answer')]}
                  />
                  {options.map((option, i) => (
                    <div className="row" key={i}>
                      <label className="radio">
                        <input
                          type="radio"
                          name={`${exercise.id}-answer`}
                          checked={answer === i}
                          onChange={() => onChange({ answer: i })}
                        />
                        <span className="visually-hidden">Option {i + 1} is the right answer</span>
                        {answer === i ? <span className="tag">Right answer</span> : null}
                      </label>
                      <TextField
                        label={`Option ${i + 1}`}
                        hideLabel
                        max={80}
                        value={option}
                        problems={under(problems, 'options', i)}
                        onChange={(v) =>
                          onChange({ options: options.map((o, j) => (j === i ? v : o)) })
                        }
                      />
                      <RowButtons
                        index={i}
                        count={options.length}
                        min={2}
                        noun="option"
                        onRemove={() =>
                          onChange({
                            options: options.filter((_, j) => j !== i),
                            // Keep pointing at the same right answer after removing one above it.
                            answer: answer === i ? 0 : answer > i ? answer - 1 : answer,
                          })
                        }
                      />
                    </div>
                  ))}
                  <AddButton
                    label="Add option"
                    disabled={options.length >= 4}
                    onClick={() => onChange({ options: [...options, ''] })}
                  />
                </fieldset>
                <CheckboxField
                  label="Keep options in this order"
                  hint="Normally the app shuffles them. Tick this for options like 'All of the above'."
                  checked={exercise.lockOrder === true}
                  onChange={(lockOrder) => onChange({ lockOrder })}
                />
                <Explanation {...props} />
              </>
            );
          }

          case 'true_false':
            return (
              <>
                <TextField
                  label="Statement"
                  max={160}
                  value={str(exercise.statement)}
                  problems={under(problems, 'statement')}
                  onChange={(statement) => onChange({ statement })}
                />
                <SelectField
                  label="The statement is"
                  value={exercise.answer === false ? 'false' : 'true'}
                  options={[
                    { value: 'true', label: 'True' },
                    { value: 'false', label: 'False' },
                  ]}
                  onChange={(v) => onChange({ answer: v === 'true' })}
                />
                <Explanation {...props} />
              </>
            );

          case 'number_input':
            return (
              <>
                <TextField
                  label="Question"
                  max={160}
                  value={str(exercise.prompt)}
                  problems={under(problems, 'prompt')}
                  onChange={(prompt) => onChange({ prompt })}
                />
                <SelectField
                  label="Answer is in"
                  value={(exercise.format as 'dollars') ?? 'number'}
                  options={FORMAT_OPTIONS}
                  onChange={(format) => onChange({ format })}
                />
                <NumberField
                  label="Right answer"
                  value={num(exercise.answer)}
                  problems={under(problems, 'answer')}
                  onChange={(answer) => onChange({ answer })}
                />
                <NumberField
                  label="Allowed difference"
                  hint="How far off still counts as right. 0 means exact; 1 means within 1 either way."
                  value={num(exercise.tolerance)}
                  problems={under(problems, 'tolerance')}
                  onChange={(tolerance) => onChange({ tolerance })}
                />
                <Explanation {...props} />
              </>
            );

          case 'match_pairs': {
            const pairs = list<{ left: string; right: string }>(exercise.pairs);
            const setPair = (i: number, side: 'left' | 'right', v: string) =>
              onChange({ pairs: pairs.map((p, j) => (j === i ? { ...p, [side]: v } : p)) });
            return (
              <>
                <TextField
                  label="Instruction"
                  max={160}
                  value={str(exercise.prompt)}
                  problems={under(problems, 'prompt')}
                  onChange={(prompt) => onChange({ prompt })}
                />
                <fieldset className="field">
                  <legend className="field-label">Pairs (the app shuffles the right side)</legend>
                  <ProblemList problems={exactly(problems, 'pairs')} />
                  {pairs.map((pair, i) => (
                    <div className="row" key={i}>
                      <TextField
                        label={`Pair ${i + 1} left`}
                        hideLabel
                        max={40}
                        value={pair.left}
                        problems={under(problems, 'pairs', i, 'left')}
                        onChange={(v) => setPair(i, 'left', v)}
                      />
                      <span aria-hidden>→</span>
                      <TextField
                        label={`Pair ${i + 1} right`}
                        hideLabel
                        max={40}
                        value={pair.right}
                        problems={under(problems, 'pairs', i, 'right')}
                        onChange={(v) => setPair(i, 'right', v)}
                      />
                      <RowButtons
                        index={i}
                        count={pairs.length}
                        min={3}
                        noun="pair"
                        onRemove={() => onChange({ pairs: pairs.filter((_, j) => j !== i) })}
                      />
                    </div>
                  ))}
                  <AddButton
                    label="Add pair"
                    disabled={pairs.length >= 5}
                    onClick={() => onChange({ pairs: [...pairs, { left: '', right: '' }] })}
                  />
                </fieldset>
                <Explanation {...props} />
              </>
            );
          }

          case 'order_steps': {
            const steps = list<string>(exercise.steps);
            return (
              <>
                <TextField
                  label="Instruction"
                  max={160}
                  value={str(exercise.prompt)}
                  problems={under(problems, 'prompt')}
                  onChange={(prompt) => onChange({ prompt })}
                />
                <fieldset className="field">
                  <legend className="field-label">
                    Steps, in the RIGHT order (the app shuffles them)
                  </legend>
                  <ProblemList problems={exactly(problems, 'steps')} />
                  {steps.map((step, i) => (
                    <div className="row" key={i}>
                      <span className="step-index">{i + 1}.</span>
                      <TextField
                        label={`Step ${i + 1}`}
                        hideLabel
                        max={80}
                        value={step}
                        problems={under(problems, 'steps', i)}
                        onChange={(v) =>
                          onChange({ steps: steps.map((s, j) => (j === i ? v : s)) })
                        }
                      />
                      <RowButtons
                        index={i}
                        count={steps.length}
                        min={3}
                        noun="step"
                        onMove={(to) => onChange({ steps: swap(steps, i, to) })}
                        onRemove={() => onChange({ steps: steps.filter((_, j) => j !== i) })}
                      />
                    </div>
                  ))}
                  <AddButton
                    label="Add step"
                    disabled={steps.length >= 6}
                    onClick={() => onChange({ steps: [...steps, ''] })}
                  />
                </fieldset>
                <Explanation {...props} />
              </>
            );
          }

          case 'fill_blank': {
            const options = list<string>(exercise.options);
            const answer = num(exercise.answer) ?? 0;
            return (
              <>
                <TextField
                  label="Sentence"
                  hint="Write ___ (three underscores) where the missing word goes. For example: GST is ___% of the price."
                  max={200}
                  multiline
                  value={str(exercise.sentence)}
                  problems={under(problems, 'sentence')}
                  onChange={(sentence) => onChange({ sentence })}
                />
                <fieldset className="field">
                  <legend className="field-label">Words to choose from (pick the right one)</legend>
                  <ProblemList
                    problems={[...exactly(problems, 'options'), ...under(problems, 'answer')]}
                  />
                  {options.map((option, i) => (
                    <div className="row" key={i}>
                      <label className="radio">
                        <input
                          type="radio"
                          name={`${exercise.id}-answer`}
                          checked={answer === i}
                          onChange={() => onChange({ answer: i })}
                        />
                        <span className="visually-hidden">Word {i + 1} is the right answer</span>
                        {answer === i ? <span className="tag">Right answer</span> : null}
                      </label>
                      <TextField
                        label={`Word ${i + 1}`}
                        hideLabel
                        max={40}
                        value={option}
                        problems={under(problems, 'options', i)}
                        onChange={(v) =>
                          onChange({ options: options.map((o, j) => (j === i ? v : o)) })
                        }
                      />
                      <RowButtons
                        index={i}
                        count={options.length}
                        min={2}
                        noun="word"
                        onRemove={() =>
                          onChange({
                            options: options.filter((_, j) => j !== i),
                            answer: answer === i ? 0 : answer > i ? answer - 1 : answer,
                          })
                        }
                      />
                    </div>
                  ))}
                  <AddButton
                    label="Add word"
                    disabled={options.length >= 4}
                    onClick={() => onChange({ options: [...options, ''] })}
                  />
                </fieldset>
                <Explanation {...props} />
              </>
            );
          }

          case 'select_all': {
            const options = list<string>(exercise.options);
            const answers = list<number>(exercise.answers);
            return (
              <>
                <TextField
                  label="Question"
                  max={160}
                  value={str(exercise.prompt)}
                  problems={under(problems, 'prompt')}
                  onChange={(prompt) => onChange({ prompt })}
                />
                <fieldset className="field">
                  <legend className="field-label">Options (tick every right one)</legend>
                  <ProblemList
                    problems={[...exactly(problems, 'options'), ...under(problems, 'answers')]}
                  />
                  {options.map((option, i) => (
                    <div className="row" key={i}>
                      <label className="radio">
                        <input
                          type="checkbox"
                          checked={answers.includes(i)}
                          onChange={(e) =>
                            onChange({
                              answers: e.target.checked
                                ? [...answers, i].sort((a, b) => a - b)
                                : answers.filter((a) => a !== i),
                            })
                          }
                        />
                        <span className="visually-hidden">Option {i + 1} is a right answer</span>
                        {answers.includes(i) ? <span className="tag">Right</span> : null}
                      </label>
                      <TextField
                        label={`Option ${i + 1}`}
                        hideLabel
                        max={80}
                        value={option}
                        problems={under(problems, 'options', i)}
                        onChange={(v) =>
                          onChange({ options: options.map((o, j) => (j === i ? v : o)) })
                        }
                      />
                      <RowButtons
                        index={i}
                        count={options.length}
                        min={3}
                        noun="option"
                        onRemove={() =>
                          onChange({
                            options: options.filter((_, j) => j !== i),
                            // Keep each tick on the same option after removing one above it.
                            answers: answers.filter((a) => a !== i).map((a) => (a > i ? a - 1 : a)),
                          })
                        }
                      />
                    </div>
                  ))}
                  <AddButton
                    label="Add option"
                    disabled={options.length >= 6}
                    onClick={() => onChange({ options: [...options, ''] })}
                  />
                </fieldset>
                <Explanation {...props} />
              </>
            );
          }

          case 'sort_buckets': {
            const buckets = list<string>(exercise.buckets);
            const items = list<{ text: string; bucket: 0 | 1 }>(exercise.items);
            const groupOptions = [0, 1].map((b) => ({
              value: String(b) as '0' | '1',
              label: buckets[b]?.trim() || `Group ${b + 1}`,
            }));
            return (
              <>
                <TextField
                  label="Instruction"
                  max={160}
                  value={str(exercise.prompt)}
                  problems={under(problems, 'prompt')}
                  onChange={(prompt) => onChange({ prompt })}
                />
                <fieldset className="field">
                  <legend className="field-label">The two groups</legend>
                  <ProblemList problems={exactly(problems, 'buckets')} />
                  <div className="row">
                    {[0, 1].map((b) => (
                      <TextField
                        key={b}
                        label={`Group ${b + 1}`}
                        max={30}
                        value={buckets[b] ?? ''}
                        problems={under(problems, 'buckets', b)}
                        onChange={(v) =>
                          onChange({
                            buckets: [0, 1].map((j) => (j === b ? v : (buckets[j] ?? ''))),
                          })
                        }
                      />
                    ))}
                  </div>
                </fieldset>
                <fieldset className="field">
                  <legend className="field-label">Items to sort (the app shuffles them)</legend>
                  <ProblemList problems={exactly(problems, 'items')} />
                  {items.map((item, i) => (
                    <div className="row" key={i}>
                      <TextField
                        label={`Item ${i + 1}`}
                        hideLabel
                        max={60}
                        value={item.text}
                        problems={under(problems, 'items', i)}
                        onChange={(text) =>
                          onChange({
                            items: items.map((it, j) => (j === i ? { ...it, text } : it)),
                          })
                        }
                      />
                      <SelectField
                        label={`Item ${i + 1} belongs in`}
                        value={String(item.bucket) as '0' | '1'}
                        options={groupOptions}
                        onChange={(v) =>
                          onChange({
                            items: items.map((it, j) =>
                              j === i ? { ...it, bucket: Number(v) as 0 | 1 } : it,
                            ),
                          })
                        }
                      />
                      <RowButtons
                        index={i}
                        count={items.length}
                        min={3}
                        noun="item"
                        onRemove={() => onChange({ items: items.filter((_, j) => j !== i) })}
                      />
                    </div>
                  ))}
                  <AddButton
                    label="Add item"
                    disabled={items.length >= 6}
                    onClick={() => onChange({ items: [...items, { text: '', bucket: 0 }] })}
                  />
                </fieldset>
                <Explanation {...props} />
              </>
            );
          }

          case 'calculator': {
            type Input = { name: string; label: string; format?: string; default?: number };
            const inputs = list<Input>(exercise.inputs);
            const setInput = (i: number, patch: Partial<Input>) =>
              onChange({
                inputs: inputs.map((inp, j) => {
                  if (j !== i) return inp;
                  const next = { ...inp, ...patch };
                  if (next.default === undefined) delete next.default;
                  return next;
                }),
              });
            return (
              <>
                <TextField
                  label="Instruction"
                  max={160}
                  value={str(exercise.prompt)}
                  problems={under(problems, 'prompt')}
                  onChange={(prompt) => onChange({ prompt })}
                />
                <fieldset className="field">
                  <legend className="field-label">Boxes the learner fills in</legend>
                  <ProblemList problems={exactly(problems, 'inputs')} />
                  {inputs.map((input, i) => (
                    <div className="calc-row" key={i}>
                      <TextField
                        label="Label"
                        max={40}
                        value={input.label}
                        problems={under(problems, 'inputs', i, 'label')}
                        onChange={(label) => setInput(i, { label })}
                      />
                      <TextField
                        label="Name in formula"
                        mono
                        value={input.name}
                        problems={under(problems, 'inputs', i, 'name')}
                        onChange={(name) => setInput(i, { name })}
                      />
                      <SelectField
                        label="Format"
                        value={(input.format as 'dollars') ?? 'number'}
                        options={FORMAT_OPTIONS}
                        onChange={(format) => setInput(i, { format })}
                      />
                      <NumberField
                        label="Starting value"
                        optional
                        value={input.default}
                        problems={under(problems, 'inputs', i, 'default')}
                        onChange={(v) => setInput(i, { default: v })}
                      />
                      <RowButtons
                        index={i}
                        count={inputs.length}
                        min={1}
                        noun="box"
                        onRemove={() => onChange({ inputs: inputs.filter((_, j) => j !== i) })}
                      />
                    </div>
                  ))}
                  <AddButton
                    label="Add box"
                    disabled={inputs.length >= 4}
                    onClick={() =>
                      onChange({
                        inputs: [
                          ...inputs,
                          { name: `value_${inputs.length + 1}`, label: '', format: 'dollars' },
                        ],
                      })
                    }
                  />
                </fieldset>
                <TextField
                  label="Formula"
                  mono
                  hint={`Use the names above with + - * / ( ) and min, max, round, abs. For example: round(${inputs[0]?.name || 'amount'} * 0.15, 2)`}
                  value={str(exercise.formula)}
                  problems={under(problems, 'formula')}
                  onChange={(formula) => onChange({ formula })}
                />
                <TextField
                  label="Result label"
                  max={40}
                  value={str(exercise.resultLabel)}
                  problems={under(problems, 'resultLabel')}
                  onChange={(resultLabel) => onChange({ resultLabel })}
                />
                <SelectField
                  label="Result is in"
                  value={(exercise.resultFormat as 'dollars') ?? 'number'}
                  options={FORMAT_OPTIONS}
                  onChange={(resultFormat) => onChange({ resultFormat })}
                />
                <p className="muted">
                  Always shown under the result (can&apos;t be changed): &ldquo;
                  {CALCULATOR_DISCLAIMER}&rdquo;
                </p>
              </>
            );
          }
        }
      })()}
    </div>
  );
}
