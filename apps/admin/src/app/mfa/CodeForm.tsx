'use client';

import { useState } from 'react';

/** A 6-digit authenticator code box. */
export function CodeForm({
  onSubmit,
  label,
}: {
  onSubmit: (code: string) => Promise<string | null>;
  label: string;
}) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(await onSubmit(code));
    setBusy(false);
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="stack">
      <label htmlFor="code">6-digit code</label>
      <input
        id="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        maxLength={6}
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
        className="input code"
        autoFocus
      />
      {error ? (
        <p role="alert" className="error">
          {error}
        </p>
      ) : null}
      <button className="button primary" disabled={busy || code.length !== 6}>
        {busy ? 'Checking…' : label}
      </button>
    </form>
  );
}
