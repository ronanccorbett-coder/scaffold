import { redirect } from 'next/navigation';

import { getAdminState } from '@/lib/admin';

export const metadata = { title: 'No access · Scaffold admin' };

export default async function NoAccessPage() {
  const state = await getAdminState();
  if (state.kind === 'signed_out') redirect('/login');
  if (state.kind !== 'no_access') redirect('/');

  return (
    <main className="narrow">
      <h1>You don&apos;t have access yet</h1>
      <p>
        You&apos;re signed in as <strong>{state.email ?? 'this account'}</strong>, but it isn&apos;t
        set up as an author, reviewer or publisher.
      </p>
      <p className="muted">
        Ask the owner to add you (docs/guides/add-an-admin.md), then log in again.
      </p>
      <form action="/auth/signout" method="post">
        <button className="button secondary">Log out</button>
      </form>
    </main>
  );
}
