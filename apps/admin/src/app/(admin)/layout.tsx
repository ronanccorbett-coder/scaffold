import Link from 'next/link';

import { requireAdmin } from '@/lib/admin';

/** Every page in here needs a signed-in admin who has entered their authenticator code. */
export default async function AdminLayout({ children }: LayoutProps<'/'>) {
  const admin = await requireAdmin();
  return (
    <>
      <header className="topbar">
        <strong>Scaffold admin</strong>
        <nav aria-label="Main">
          <Link href="/">Units</Link>
        </nav>
        <span className="muted">
          {admin.profile?.display_name ?? admin.user.email} · {admin.roles.join(', ')}
        </span>
        <form action="/auth/signout" method="post">
          <button className="button link">Log out</button>
        </form>
      </header>
      <main className="page">{children}</main>
    </>
  );
}
