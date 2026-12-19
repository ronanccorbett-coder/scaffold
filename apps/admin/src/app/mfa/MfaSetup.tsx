'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { supabaseBrowser } from '@/lib/supabase/client';

import { CodeForm } from './CodeForm';

type Enrolment = { factorId: string; qr: string; secret: string };

/** First visit: link an authenticator app (Google Authenticator, 1Password, etc.). */
export function MfaSetup() {
  const router = useRouter();
  const [enrolment, setEnrolment] = useState<Enrolment | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const mfa = supabaseBrowser().auth.mfa;
      // Clear any half-finished setup from an earlier visit, so it doesn't pile up.
      const { data: factors } = await mfa.listFactors();
      for (const f of factors?.all ?? []) {
        if (f.factor_type === 'totp' && f.status === 'unverified')
          await mfa.unenroll({ factorId: f.id });
      }
      const { data, error: e } = await mfa.enroll({
        factorType: 'totp',
        friendlyName: 'Scaffold admin',
        // Shown in the authenticator app. Without it Supabase uses the Site URL
        // ("scaffold://", for the phone app), which it can't turn into a QR code.
        issuer: 'Scaffold admin',
      });
      if (cancelled) return;
      if (e || !data) setError("Couldn't start authenticator setup. Reload the page to try again.");
      else setEnrolment({ factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function verify(code: string) {
    if (!enrolment) return 'Still setting up. Wait a moment.';
    const { error: e } = await supabaseBrowser().auth.mfa.challengeAndVerify({
      factorId: enrolment.factorId,
      code,
    });
    if (e) return "That code didn't work. Codes change every 30 seconds, so try the newest one.";
    router.replace('/');
    router.refresh();
    return null;
  }

  return (
    <>
      <h1>Set up your authenticator</h1>
      <p>
        Admin accounts need a second step. Install an authenticator app (for example Google
        Authenticator), then scan this code with it.
      </p>
      {error ? (
        <p role="alert" className="error">
          {error}
        </p>
      ) : null}
      {enrolment ? (
        <>
          <img
            src={enrolment.qr}
            alt="QR code for your authenticator app"
            width={200}
            height={200}
          />
          <p className="muted">
            Can&apos;t scan it? Type this key into the app instead: <code>{enrolment.secret}</code>
          </p>
          <CodeForm onSubmit={verify} label="Finish setup" />
        </>
      ) : error ? null : (
        <p>Preparing…</p>
      )}
    </>
  );
}
