'use client';

import { useRouter } from 'next/navigation';

import { supabaseBrowser } from '@/lib/supabase/client';

import { CodeForm } from './CodeForm';

export function MfaVerify({ factorId }: { factorId: string }) {
  const router = useRouter();
  async function verify(code: string) {
    const { error } = await supabaseBrowser().auth.mfa.challengeAndVerify({ factorId, code });
    if (error)
      return "That code didn't work. Codes change every 30 seconds, so try the newest one.";
    router.replace('/');
    router.refresh();
    return null;
  }
  return (
    <>
      <h1>Enter your code</h1>
      <p>Open your authenticator app and type the 6-digit code for Scaffold admin.</p>
      <CodeForm onSubmit={verify} label="Continue" />
    </>
  );
}
