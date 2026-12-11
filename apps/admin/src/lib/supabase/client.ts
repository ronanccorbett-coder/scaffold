'use client';

import { createBrowserClient } from '@supabase/ssr';

import { env } from '../env';

/** Supabase in the browser (sign-in buttons, authenticator setup). */
export function supabaseBrowser() {
  return createBrowserClient(env.supabaseUrl, env.supabaseAnonKey);
}
