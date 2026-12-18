import 'server-only';

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

import { assertConfigured, env } from '../env';

/** Supabase for Server Components, Server Actions and Route Handlers, acting as the signed-in admin. */
export async function supabaseServer() {
  // Reading cookies first also tells Next this page depends on the visitor (never pre-built).
  const cookieStore = await cookies();
  assertConfigured();
  return createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component, where cookies are read-only. The proxy
          // refreshes the session on every request, so this is safe to ignore.
        }
      },
    },
  });
}
