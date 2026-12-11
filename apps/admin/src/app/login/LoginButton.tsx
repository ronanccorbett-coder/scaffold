'use client';

import { useState } from 'react';

import { supabaseBrowser } from '@/lib/supabase/client';

export function LoginButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function login() {
    setBusy(true);
    setError(null);
    const { error: e } = await supabaseBrowser().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (e) {
      setError("Couldn't start Google sign-in. Try again.");
      setBusy(false);
    }
  }

  return (
    <>
      {error ? (
        <p role="alert" className="error">
          {error}
        </p>
      ) : null}
      <button className="button primary" onClick={() => void login()} disabled={busy}>
        {busy ? 'Opening Google…' : 'Continue with Google'}
      </button>
    </>
  );
}
