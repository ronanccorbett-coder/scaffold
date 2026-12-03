/**
 * "Continue with Google", using a secure in-app browser pop-up (works in Expo Go).
 * Decision: docs/decisions.md → "Google sign-in uses the browser pop-up for now".
 *
 * Steps: Supabase gives us Google's sign-in page → the user signs in there →
 * Google sends them back to the app with a one-time code → we swap the code
 * for a session, which is saved in the secure keychain.
 */
import { makeRedirectUri } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';

import { supabase } from '@/lib/supabase';

import { FriendlyError, NOT_CONNECTED } from './errors';

// Closes the pop-up properly if the app was reopened by the redirect.
WebBrowser.maybeCompleteAuthSession();

export type GoogleResult = 'signed_in' | 'cancelled';

/** Where Google sends the user back to. Must be in Supabase's allowed redirect URLs. */
export function googleRedirectUri(): string {
  return makeRedirectUri({ scheme: 'scaffold', path: 'auth/callback' });
}

export async function signInWithGoogle(): Promise<GoogleResult> {
  if (!supabase) throw new FriendlyError(NOT_CONNECTED);
  const redirectTo = googleRedirectUri();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error || !data.url) throw error ?? new Error('No sign-in URL returned');

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return 'cancelled';

  const url = new URL(result.url);
  const providerError = url.searchParams.get('error_description') ?? url.searchParams.get('error');
  if (providerError) {
    throw new FriendlyError(
      "Google didn't let you in that time. Give it another go.",
      providerError,
    );
  }
  const code = url.searchParams.get('code');
  if (!code) throw new Error('Sign-in finished without a code');

  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) throw exchangeError;
  return 'signed_in';
}
