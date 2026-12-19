'use client';

/**
 * One exercise on a phone screen, as the learner sees it: answer, Check,
 * feedback, Continue. The admin panel's preview of the app's lesson player
 * (prompt §4.4). Marking uses the shared rules in @scaffold/content-schema, so
 * the app (phase 4) marks answers exactly the same way.
 */
import { CheckCircle, CheckSquare, Square, XCircle } from '@phosphor-icons/react';
import {
  CALCULATOR_DISCLAIMER,
  checkAnswer,
  correctAnswerLines,
  formatNumber,
  isScored,
  runCalculator,
  shuffled,
  type Exercise,
  type Response,
} from '@scaffold/content-schema';
import { useMemo, useState } from 'react';

type Props = {
  exercise: Exercise;
  /** Called on Continue: true/false for scored cards, null for teaching cards and calculators. */
  onContinue: (correct: boolean | null) => void;
  /** Changes the shuffle, e.g. per play-through. */
  seed?: string;
  isRetry?: boolean;
};

export function ExerciseStep({ exercise, onContinue, seed = '', isRetry = false }: Props) {
  const [response, setResponse] = useState<Response | null>(null);
  const [result, setResult] = useState<boolean | null>(null);
  const checked = result !== null;
  const scored = isScored(exercise);

  function check() {
    if (!response) return;
    setResult(checkAnswer(exercise, response).correct);
  }

  return (
    <div className="step slide-in">
      {isRetry ? <p className="step-retry">Let&apos;s try this one again</p> : null}
      <div className={`step-body${result === false ? ' shake' : ''}`}>
        <Body
          exercise={exercise}
          seed={`${exercise.id}:${seed}`}
          response={response}
          onResponse={setResponse}
          locked={checked}
        />
      </div>

      {checked ? (
        <div
          className={`sheet sheet-in ${result ? 'sheet-correct' : 'sheet-incorrect'}`}
          role="status"
          aria-live="polite"
        >
          <p className="sheet-title">
            {result ? (
              <CheckCircle weight="fill" size={28} aria-hidden />
            ) : (
              <XCircle weight="fill" size={28} aria-hidden />
            )}
            {result ? 'Nice one!' : 'Not quite'}
          </p>
          {!result ? (
            <>
              <p className="sheet-label">Correct answer:</p>
              {correctAnswerLines(exercise).map((line) => (
                <p key={line} className="sheet-answer">
                  {line}
                </p>
              ))}
              {'explanation' in exercise ? <p>{exercise.explanation}</p> : null}
            </>
          ) : null}
          <button
            className={`pbutton ${result ? 'pbutton-correct' : 'pbutton-incorrect'}`}
            onClick={() => onContinue(result)}
            autoFocus
          >
            Continue
          </button>
        </div>
      ) : (
        <div className="step-footer">
          {scored ? (
            <button className="pbutton pbutton-primary" disabled={!response} onClick={check}>
              Check
            </button>
          ) : (
            <button className="pbutton pbutton-primary" onClick={() => onContinue(null)}>
              Continue
            </button>
          )}
        </div>
      )}
    </div>
  );
}

type BodyProps = {
  exercise: Exercise;
  seed: string;
  response: Response | null;
  onResponse: (r: Response | null) => void;
  locked: boolean;
};

function Body({ exercise, seed, response, onResponse, locked }: BodyProps) {
  switch (exercise.type) {
    case 'info_card':
      return (
        <>
          {exercise.title ? <h2 className="step-title">{exercise.title}</h2> : null}
          <p className="step-text">{exercise.body}</p>
        </>
      );
    case 'multiple_choice':
      return <MultipleChoiceBody exercise={exercise} {...{ seed, response, onResponse, locked }} />;
    case 'true_false': {
      const picked = response?.type === 'true_false' ? response.answer : null;
      return (
        <>
          <h2 className="step-title">True or false?</h2>
          <p className="step-text">{exercise.statement}</p>
          <div className="choice-row">
            {[true, false].map((v) => (
              <button
                key={String(v)}
                className="choice choice-big"
                aria-pressed={picked === v}
                disabled={locked}
                onClick={() => onResponse({ type: 'true_false', answer: v })}
              >
                {v ? 'True' : 'False'}
              </button>
            ))}
          </div>
        </>
      );
    }
    case 'number_input': {
      const text = response?.type === 'number_input' ? response.text : '';
      return (
        <>
          <h2 className="step-title">{exercise.prompt}</h2>
          <div className="number-box">
            {exercise.format === 'dollars' ? <span aria-hidden>$</span> : null}
            <input
              aria-label="Your answer"
              inputMode="decimal"
              className="pinput"
              value={text}
              disabled={locked}
              onChange={(e) =>
                onResponse(
                  e.target.value.trim() ? { type: 'number_input', text: e.target.value } : null,
                )
              }
            />
            {exercise.format === 'percent' ? <span aria-hidden>%</span> : null}
          </div>
        </>
      );
    }
    case 'match_pairs':
      return <MatchPairsBody exercise={exercise} {...{ seed, response, onResponse, locked }} />;
    case 'order_steps':
      return <OrderStepsBody exercise={exercise} {...{ seed, response, onResponse, locked }} />;
    case 'calculator':
      return <CalculatorBody exercise={exercise} />;
    case 'fill_blank':
      return <FillBlankBody exercise={exercise} {...{ seed, response, onResponse, locked }} />;
    case 'select_all':
      return <SelectAllBody exercise={exercise} {...{ seed, response, onResponse, locked }} />;
    case 'sort_buckets':
      return <SortBucketsBody exercise={exercise} {...{ seed, response, onResponse, locked }} />;
  }
}

function FillBlankBody({
  exercise,
  seed,
  response,
  onResponse,
  locked,
}: BodyProps & { exercise: Extract<Exercise, { type: 'fill_blank' }> }) {
  const order = useMemo(
    () =>
      shuffled(
        exercise.options.map((_, i) => i),
        seed,
      ),
    [exercise, seed],
  );
  const picked = response?.type === 'fill_blank' ? response.choice : null;
  const [before, after] = exercise.sentence.split('___');
  const word = picked === null ? null : exercise.options[picked];
  return (
    <>
      <h2 className="step-title">Fill the gap</h2>
      <p className="step-text" aria-label={`${before}${word ?? 'blank'}${after}`}>
        {before}
        <span className={`gap${word ? ' gap-filled' : ''}`}>{word ?? '\u2007'.repeat(6)}</span>
        {after}
      </p>
      <div className="choice-list">
        {order.map((i) => (
          <button
            key={i}
            className="choice"
            aria-pressed={picked === i}
            disabled={locked}
            onClick={() => onResponse({ type: 'fill_blank', choice: i })}
          >
            {exercise.options[i]}
          </button>
        ))}
      </div>
    </>
  );
}

function SelectAllBody({
  exercise,
  seed,
  response,
  onResponse,
  locked,
}: BodyProps & { exercise: Extract<Exercise, { type: 'select_all' }> }) {
  const order = useMemo(
    () =>
      shuffled(
        exercise.options.map((_, i) => i),
        seed,
      ),
    [exercise, seed],
  );
  const picked = response?.type === 'select_all' ? response.choices : [];
  const toggle = (i: number) => {
    const next = picked.includes(i) ? picked.filter((p) => p !== i) : [...picked, i];
    onResponse(next.length ? { type: 'select_all', choices: next } : null);
  };
  return (
    <>
      <h2 className="step-title">{exercise.prompt}</h2>
      <p className="step-hint">Tick every right answer.</p>
      <div className="choice-list">
        {order.map((i) => (
          <button
            key={i}
            role="checkbox"
            className="choice"
            aria-checked={picked.includes(i)}
            aria-pressed={picked.includes(i)}
            disabled={locked}
            onClick={() => toggle(i)}
          >
            <span className="tickbox" aria-hidden>
              {picked.includes(i) ? <CheckSquare weight="fill" /> : <Square weight="bold" />}
            </span>
            {exercise.options[i]}
          </button>
        ))}
      </div>
    </>
  );
}

function SortBucketsBody({
  exercise,
  seed,
  onResponse,
  locked,
}: BodyProps & { exercise: Extract<Exercise, { type: 'sort_buckets' }> }) {
  const order = useMemo(
    () =>
      shuffled(
        exercise.items.map((i) => i.text),
        seed,
      ),
    [exercise, seed],
  );
  const [placed, setPlaced] = useState<{ text: string; bucket: 0 | 1 }[]>([]);
  const next = order.find((t) => !placed.some((p) => p.text === t)) ?? null;
  const update = (list: typeof placed) => {
    setPlaced(list);
    onResponse(
      list.length === exercise.items.length ? { type: 'sort_buckets', placements: list } : null,
    );
  };
  return (
    <>
      <h2 className="step-title">{exercise.prompt}</h2>
      {next ? (
        <div key={next} className="sort-card pop-in">
          <span className="step-hint">Where does this go?</span>
          <strong>{next}</strong>
        </div>
      ) : (
        <p className="step-hint">All sorted. Tap an item to move it back.</p>
      )}
      <div className="pairs">
        {exercise.buckets.map((name, b) => (
          <div key={name} className="choice-list">
            <button
              className="choice choice-bucket"
              disabled={locked || !next}
              onClick={() => next && update([...placed, { text: next, bucket: b as 0 | 1 }])}
            >
              {name}
            </button>
            {placed
              .filter((p) => p.bucket === b)
              .map((p) => (
                <button
                  key={p.text}
                  className="choice"
                  disabled={locked}
                  onClick={() => update(placed.filter((x) => x.text !== p.text))}
                >
                  {p.text}
                </button>
              ))}
          </div>
        ))}
      </div>
    </>
  );
}

function MultipleChoiceBody({
  exercise,
  seed,
  response,
  onResponse,
  locked,
}: BodyProps & { exercise: Extract<Exercise, { type: 'multiple_choice' }> }) {
  const order = useMemo(() => {
    const indexes = exercise.options.map((_, i) => i);
    return exercise.lockOrder ? indexes : shuffled(indexes, seed);
  }, [exercise, seed]);
  const picked = response?.type === 'multiple_choice' ? response.choice : null;
  return (
    <>
      <h2 className="step-title">{exercise.prompt}</h2>
      <div className="choice-list">
        {order.map((i) => (
          <button
            key={i}
            className="choice"
            aria-pressed={picked === i}
            disabled={locked}
            onClick={() => onResponse({ type: 'multiple_choice', choice: i })}
          >
            {exercise.options[i]}
          </button>
        ))}
      </div>
    </>
  );
}

function MatchPairsBody({
  exercise,
  seed,
  response,
  onResponse,
  locked,
}: BodyProps & { exercise: Extract<Exercise, { type: 'match_pairs' }> }) {
  const rights = useMemo(
    () =>
      shuffled(
        exercise.pairs.map((p) => p.right),
        seed,
      ),
    [exercise, seed],
  );
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [pairs, setPairs] = useState<{ left: string; right: string }[]>(
    response?.type === 'match_pairs' ? response.pairs : [],
  );

  function update(next: { left: string; right: string }[]) {
    setPairs(next);
    onResponse(next.length === exercise.pairs.length ? { type: 'match_pairs', pairs: next } : null);
  }
  const numberOf = (side: 'left' | 'right', value: string) => {
    const i = pairs.findIndex((p) => p[side] === value);
    return i === -1 ? null : i + 1;
  };

  function tapLeft(left: string) {
    if (numberOf('left', left)) update(pairs.filter((p) => p.left !== left));
    else setSelectedLeft(selectedLeft === left ? null : left);
  }
  function tapRight(right: string) {
    if (numberOf('right', right)) return update(pairs.filter((p) => p.right !== right));
    if (selectedLeft) {
      update([...pairs, { left: selectedLeft, right }]);
      setSelectedLeft(null);
    }
  }

  return (
    <>
      <h2 className="step-title">{exercise.prompt}</h2>
      <p className="step-hint">Tap one on the left, then its match on the right.</p>
      <div className="pairs">
        <div className="choice-list">
          {exercise.pairs.map(({ left }) => {
            const n = numberOf('left', left);
            return (
              <button
                key={left}
                className="choice"
                aria-pressed={selectedLeft === left || n !== null}
                disabled={locked}
                onClick={() => tapLeft(left)}
              >
                {n ? <span className="pair-number">{n}</span> : null}
                {left}
              </button>
            );
          })}
        </div>
        <div className="choice-list">
          {rights.map((right) => {
            const n = numberOf('right', right);
            return (
              <button
                key={right}
                className="choice"
                aria-pressed={n !== null}
                disabled={locked || (!selectedLeft && n === null)}
                onClick={() => tapRight(right)}
              >
                {n ? <span className="pair-number">{n}</span> : null}
                {right}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

function OrderStepsBody({
  exercise,
  seed,
  onResponse,
  locked,
}: BodyProps & { exercise: Extract<Exercise, { type: 'order_steps' }> }) {
  const pool = useMemo(() => shuffled(exercise.steps, seed), [exercise, seed]);
  const [placed, setPlaced] = useState<string[]>([]);

  function update(next: string[]) {
    setPlaced(next);
    onResponse(next.length === exercise.steps.length ? { type: 'order_steps', order: next } : null);
  }

  return (
    <>
      <h2 className="step-title">{exercise.prompt}</h2>
      <p className="step-hint">Tap the steps in order. Tap a placed step to take it back.</p>
      <ol className="placed" aria-label="Your order">
        {placed.map((step, i) => (
          <li key={step}>
            <button
              className="choice"
              disabled={locked}
              onClick={() => update(placed.filter((s) => s !== step))}
            >
              <span className="pair-number">{i + 1}</span>
              {step}
            </button>
          </li>
        ))}
      </ol>
      <div className="choice-list" aria-label="Steps to place">
        {pool
          .filter((s) => !placed.includes(s))
          .map((step) => (
            <button
              key={step}
              className="choice"
              disabled={locked}
              onClick={() => update([...placed, step])}
            >
              {step}
            </button>
          ))}
      </div>
    </>
  );
}

function CalculatorBody({ exercise }: { exercise: Extract<Exercise, { type: 'calculator' }> }) {
  const [texts, setTexts] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      exercise.inputs.map((i) => [i.name, i.default === undefined ? '' : String(i.default)]),
    ),
  );
  const result = runCalculator(exercise, texts);
  return (
    <>
      <h2 className="step-title">{exercise.prompt}</h2>
      <div className="stack">
        {exercise.inputs.map((input) => (
          <label key={input.name} className="calc-input">
            <span>{input.label}</span>
            <span className="number-box">
              {input.format === 'dollars' ? <span aria-hidden>$</span> : null}
              <input
                inputMode="decimal"
                aria-label={input.label}
                className="pinput"
                value={texts[input.name] ?? ''}
                onChange={(e) => setTexts({ ...texts, [input.name]: e.target.value })}
              />
              {input.format === 'percent' ? <span aria-hidden>%</span> : null}
            </span>
          </label>
        ))}
      </div>
      <div className="calc-result" aria-live="polite">
        <span>{exercise.resultLabel}</span>
        <strong>{result === null ? '…' : formatNumber(result, exercise.resultFormat)}</strong>
      </div>
      <p className="disclaimer">{CALCULATOR_DISCLAIMER}</p>
    </>
  );
}
