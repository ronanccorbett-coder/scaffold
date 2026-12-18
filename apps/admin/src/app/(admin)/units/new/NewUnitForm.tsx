'use client';

import { useActionState } from 'react';

import { createUnit, type CreateUnitState } from '../actions';

const initial: CreateUnitState = { message: null };

export function NewUnitForm() {
  const [state, action, pending] = useActionState(createUnit, initial);
  return (
    <form action={action} className="stack">
      <label htmlFor="title">Title</label>
      <input id="title" name="title" className="input" maxLength={60} required autoFocus />
      <label htmlFor="course">Course</label>
      <input id="course" name="course" className="input" defaultValue="money-basics" required />
      <p className="muted hint">
        Units in the same course appear together in the app. Lowercase words and dashes.
      </p>
      {state.message ? (
        <p role="alert" className="error">
          {state.message}
        </p>
      ) : null}
      <button className="button primary" disabled={pending}>
        {pending ? 'Creating…' : 'Create unit'}
      </button>
    </form>
  );
}
