import 'server-only';

import type { User } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';

import { supabaseServer } from './supabase/server';

export type AdminRole = 'author' | 'reviewer' | 'publisher';

export type Admin = {
  user: User;
  roles: AdminRole[];
  /** From admin_profiles. Reviewers need one before they can approve. */
  profile: { display_name: string; qualification: string | null } | null;
};

export type AdminState =
  | { kind: 'signed_out' }
  | { kind: 'no_access'; email: string | undefined }
  | { kind: 'needs_mfa_setup' }
  | { kind: 'needs_mfa_code'; factorId: string }
  | ({ kind: 'ok' } & Admin);

/**
 * Where a visitor stands. Order matters: signed in → has an admin role →
 * has entered their authenticator code (aal2). The database enforces the same
 * rules, so this is about showing the right screen, not the only lock.
 */
export async function getAdminState(): Promise<AdminState> {
  const supabase = await supabaseServer();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return { kind: 'signed_out' };

  const { data: roles, error } = await supabase.rpc('my_admin_roles');
  if (error) throw error;
  if (!roles || roles.length === 0) return { kind: 'no_access', email: user.email };

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel !== 'aal2') {
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const verified = factors?.totp.find((f) => f.status === 'verified');
    return verified
      ? { kind: 'needs_mfa_code', factorId: verified.id }
      : { kind: 'needs_mfa_setup' };
  }

  const { data: profile } = await supabase
    .from('admin_profiles')
    .select('display_name, qualification')
    .eq('user_id', user.id)
    .maybeSingle();

  return { kind: 'ok', user, roles: roles as AdminRole[], profile };
}

/** For admin pages: returns the admin, or sends them to the right step. */
export async function requireAdmin(): Promise<Admin> {
  const state = await getAdminState();
  if (state.kind === 'signed_out') redirect('/login');
  if (state.kind === 'no_access') redirect('/no-access');
  if (state.kind !== 'ok') redirect('/mfa');
  return state;
}

export function hasRole(admin: Admin, role: AdminRole): boolean {
  return admin.roles.includes(role);
}
