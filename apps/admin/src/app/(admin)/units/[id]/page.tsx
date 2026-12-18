import { notFound } from 'next/navigation';

import { UnitEditor } from '@/components/editor/UnitEditor';
import { hasRole, requireAdmin } from '@/lib/admin';
import type { DraftUnit } from '@/lib/editor/document';
import { supabaseServer } from '@/lib/supabase/server';

export const metadata = { title: 'Edit unit · Scaffold admin' };

export default async function UnitPage({ params }: PageProps<'/units/[id]'>) {
  const { id } = await params;
  const admin = await requireAdmin();
  const supabase = await supabaseServer();
  const { data: unit, error } = await supabase
    .from('content_units')
    .select('id, document, content_hash, status, live')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!unit) notFound();

  return (
    <UnitEditor
      key={unit.content_hash as string}
      initialDoc={unit.document as DraftUnit}
      initialHash={unit.content_hash as string}
      status={unit.status as 'draft' | 'in_review' | 'approved'}
      live={unit.live as boolean}
      canEdit={hasRole(admin, 'author')}
    />
  );
}
