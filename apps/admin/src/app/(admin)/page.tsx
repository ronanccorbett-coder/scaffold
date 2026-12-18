import Link from 'next/link';

import { hasRole, requireAdmin } from '@/lib/admin';
import { supabaseServer } from '@/lib/supabase/server';

export const metadata = { title: 'Units · Scaffold admin' };

const statusLabel: Record<string, string> = {
  draft: 'Draft',
  in_review: 'In review',
  approved: 'Approved',
};
const freshnessLabel: Record<string, string> = {
  ok: 'Facts current',
  due_soon: 'Re-check due soon',
  expired: 'Re-check overdue',
  never_approved: 'Not yet approved',
};

type Row = {
  id: string;
  title: string;
  status: string;
  live: boolean;
  updated_at: string;
};

export default async function UnitsPage() {
  const admin = await requireAdmin();
  const supabase = await supabaseServer();
  const [{ data: units, error }, { data: freshness }] = await Promise.all([
    supabase.from('content_units').select('id, title, status, live, updated_at').order('position'),
    supabase.from('unit_freshness').select('unit_id, freshness'),
  ]);
  if (error) throw error;
  const fresh = new Map((freshness ?? []).map((f) => [f.unit_id as string, f.freshness as string]));

  return (
    <>
      <div className="page-head">
        <h1>Units</h1>
        {hasRole(admin, 'author') ? (
          <Link href="/units/new" className="button primary as-link">
            New unit
          </Link>
        ) : null}
      </div>
      {!units || units.length === 0 ? (
        <div className="card">
          <p>
            <strong>No units yet.</strong>
          </p>
          <p className="muted">
            Click <strong>New unit</strong> to start one. Review and publishing are still being
            built, so units can&apos;t reach the app yet.
          </p>
        </div>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Unit</th>
              <th scope="col">Status</th>
              <th scope="col">In the app</th>
              <th scope="col">Freshness</th>
              <th scope="col">Last edited</th>
            </tr>
          </thead>
          <tbody>
            {(units as Row[]).map((u) => (
              <tr key={u.id}>
                <td>
                  <Link href={`/units/${u.id}`}>{u.title}</Link>
                </td>
                <td>
                  <span className={`pill pill-${u.status}`}>
                    {statusLabel[u.status] ?? u.status}
                  </span>
                </td>
                <td>{u.live ? 'Yes' : 'No'}</td>
                <td>{freshnessLabel[fresh.get(u.id) ?? 'never_approved']}</td>
                <td>{new Date(u.updated_at).toLocaleDateString('en-NZ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
