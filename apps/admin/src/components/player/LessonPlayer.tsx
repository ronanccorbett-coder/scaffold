'use client';

/** Plays a whole lesson like the app will: progress bar, wrong answers repeated at the end, results. */
import { X } from '@phosphor-icons/react';
import {
  advance,
  currentStep,
  isFinished,
  lessonResult,
  progress,
  recordAnswer,
  startLesson,
  type Lesson,
} from '@scaffold/content-schema';
import { useState } from 'react';

import { ExerciseStep } from './ExerciseStep';

export function LessonPlayer({ lesson, onClose }: { lesson: Lesson; onClose: () => void }) {
  const [round, setRound] = useState(0);
  const [run, setRun] = useState(() => startLesson(lesson));
  const step = currentStep(run);

  function restart() {
    setRun(startLesson(lesson));
    setRound((r) => r + 1);
  }

  return (
    <div className="player">
      <div className="player-top">
        <button className="icon-button" aria-label="Close lesson" onClick={onClose}>
          <X weight="bold" size={24} aria-hidden />
        </button>
        <div
          className="progress"
          role="progressbar"
          aria-label="Lesson progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress(run) * 100)}
        >
          <div className="progress-fill" style={{ width: `${progress(run) * 100}%` }} />
        </div>
      </div>

      {isFinished(run) || !step ? (
        <Complete run={run} onAgain={restart} onClose={onClose} />
      ) : (
        <ExerciseStep
          key={`${round}:${run.index}`}
          exercise={step.exercise}
          isRetry={step.isRetry}
          seed={`${round}:${run.index}`}
          onContinue={(correct) =>
            setRun((r) => advance(correct === null ? r : recordAnswer(r, correct)))
          }
        />
      )}
    </div>
  );
}

function Complete({
  run,
  onAgain,
  onClose,
}: {
  run: ReturnType<typeof startLesson>;
  onAgain: () => void;
  onClose: () => void;
}) {
  const result = lessonResult(run);
  return (
    <div className="step">
      <div className="step-body complete">
        <h2 className="step-title">Lesson complete</h2>
        <p className="big-number">{result.accuracy}%</p>
        <p>
          {result.scored === 0
            ? 'No scored questions in this lesson.'
            : `${result.rightFirstTime} of ${result.scored} right first time${result.perfect ? ', a perfect lesson' : ''}.`}
        </p>
        <p className="step-hint">
          Preview only: XP, streaks and chests are worked out by the server in the real app.
        </p>
      </div>
      <div className="step-footer stack">
        <button className="pbutton pbutton-primary" onClick={onClose}>
          Done
        </button>
        <button className="pbutton pbutton-secondary" onClick={onAgain}>
          Play again
        </button>
      </div>
    </div>
  );
}
