import { hasRole, requireAdmin } from '@/lib/admin';

import { NewUnitForm } from './NewUnitForm';

export const metadata = { title: 'New unit · Scaffold admin' };

export default async function NewUnitPage() {
  const admin = await requireAdmin();
  if (!hasRole(admin, 'author')) {
    return (
      <div className="card">
        <p>Only authors can create units.</p>
      </div>
    );
  }
  return (
    <div className="narrow-form">
      <h1>New unit</h1>
      <p className="muted">
        A unit is a topic, like &quot;GST basics&quot;, made of a few short lessons. You can change
        the title later.
      </p>
      <NewUnitForm />
    </div>
  );
}
