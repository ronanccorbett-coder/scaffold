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

/**
 * 'sign_in': log in, or create an account the first time.
 * 'link': a guest saves their progress. Google is added to the guest's existing
 * account, so the same user ID (and all their XP and streak) carries on.
 */
export type GoogleMode = 'sign_in' | 'link';

/** Shown when a guest tries to save to a Google account that already has a Scaffold account. */
export const GOOGLE_ALREADY_USED =
  'That Google account already has a Scaffold account. To use it, delete this guest account, then log in with Google.';

export async function signInWithGoogle(mode: GoogleMode = 'sign_in'): Promise<GoogleResult> {
  if (!supabase) throw new FriendlyError(NOT_CONNECTED);
  const redirectTo = googleRedirectUri();

  const { data, error } =
    mode === 'link'
      ? await supabase.auth.linkIdentity({
          provider: 'google',
          options: { redirectTo, skipBrowserRedirect: true },
        })
      : await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo, skipBrowserRedirect: true },
        });
  if (error || !data.url) throw error ?? new Error('No sign-in URL returned');

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return 'cancelled';

  const url = new URL(result.url);
  const providerError = url.searchParams.get('error_description') ?? url.searchParams.get('error');
  if (providerError) {
    if (mode === 'link' && /already|exists|linked/i.test(providerError)) {
      throw new FriendlyError(GOOGLE_ALREADY_USED, providerError);
    }
    throw new FriendlyError(
      "Google didn't let you in that time. Give it another go.",
      providerError,
    );
  }
  const code = url.searchParams.get('code');
  if (!code) throw new Error('Sign-in finished without a code');

  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) throw exchangeError;
  // Linking changes the account's providers; fetch the fresh user so screens update.
  if (mode === 'link') await supabase.auth.refreshSession();
  return 'signed_in';
}
