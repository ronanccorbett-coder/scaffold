'use server';

import { redirect } from 'next/navigation';

import type { DraftUnit } from '@/lib/editor/document';
import { newUnit } from '@/lib/editor/document';
import { fromDbError, type ActionResult } from '@/lib/errors';
import { supabaseServer } from '@/lib/supabase/server';

/** Today in New Zealand, e.g. "2026-12-18". */
function nzToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Auckland' }).format(new Date());
}

export type CreateUnitState = { message: string | null };

export async function createUnit(_prev: CreateUnitState, form: FormData): Promise<CreateUnitState> {
  const title = String(form.get('title') ?? '').trim();
  const course = String(form.get('course') ?? '').trim();
  if (!title) return { message: 'Give the unit a title.' };
  if (title.length > 60) return { message: 'Keep the title to 60 characters or fewer.' };
  if (!course) return { message: 'Say which course it belongs to.' };

  const unit = newUnit(title, course, nzToday());
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc('save_unit', { doc: unit, expected_hash: null });
  if (error) return { message: fromDbError(error).message };
  redirect(`/units/${unit.id}`);
}

/**
 * Saves a draft. `expectedHash` is the version the author started from: if
 * someone else saved in between, the database refuses (nothing is overwritten).
 * Returns the new version's hash.
 */
export async function saveUnit(
  doc: DraftUnit,
  expectedHash: string,
): Promise<ActionResult<string>> {
  const supabase = await supabaseServer();
  const { data, error } = await supabase.rpc('save_unit', { doc, expected_hash: expectedHash });
  if (error) return fromDbError(error);
  return { ok: true, value: data as string };
}
