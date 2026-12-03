/**
 * The app's connection to Supabase (accounts and database).
 * It uses only the public anon key; row level security decides what each user can see.
 * `supabase` is null when the URL or key isn't configured, and screens then
 * show a clear "not connected" message instead of crashing.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { AppState } from 'react-native';

import { createChunkedStorage } from './chunkedSecureStore';
import { env } from './env';

export const supabase: SupabaseClient | null =
  env.supabaseUrl && env.supabaseAnonKey
    ? createClient(env.supabaseUrl, env.supabaseAnonKey, {
        auth: {
          storage: createChunkedStorage(SecureStore),
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
          flowType: 'pkce',
        },
      })
    : null;

// Only refresh sign-in tokens while the app is on screen (Supabase's guidance for mobile).
if (supabase) {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') void supabase.auth.startAutoRefresh();
    else void supabase.auth.stopAutoRefresh();
  });
}
