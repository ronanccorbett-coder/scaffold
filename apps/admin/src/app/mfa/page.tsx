import { redirect } from 'next/navigation';

import { getAdminState } from '@/lib/admin';

import { MfaSetup } from './MfaSetup';
import { MfaVerify } from './MfaVerify';

export const metadata = { title: 'Authenticator code · Scaffold admin' };

export default async function MfaPage() {
  const state = await getAdminState();
  if (state.kind === 'signed_out') redirect('/login');
  if (state.kind === 'no_access') redirect('/no-access');
  if (state.kind === 'ok') redirect('/');

  return (
    <main className="narrow">
      {state.kind === 'needs_mfa_setup' ? <MfaSetup /> : <MfaVerify factorId={state.factorId} />}
      <form action="/auth/signout" method="post">
        <button className="button link">Log out</button>
      </form>
    </main>
  );
}
