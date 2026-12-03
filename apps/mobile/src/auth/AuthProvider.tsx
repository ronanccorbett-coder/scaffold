/**
 * Keeps track of who is signed in. Screens read it with useAuth().
 * The session itself lives in the secure keychain (see lib/supabase.ts).
 */
import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { reportError } from '@/lib/monitoring';
import { supabase } from '@/lib/supabase';

type AuthState = {
  session: Session | null;
  /** True until we've checked the keychain for a saved session. */
  loading: boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) return;
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch((error: unknown) => reportError(error, { where: 'restore session' }))
      .finally(() => setLoading(false));

    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      session,
      loading,
      signOut: async () => {
        if (!supabase) return;
        // 'local' signs out this phone only, and works even with no signal.
        const { error } = await supabase.auth.signOut({ scope: 'local' });
        if (error) reportError(error, { where: 'sign out' });
      },
    }),
    [session, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside <AuthProvider>');
  return auth;
}
