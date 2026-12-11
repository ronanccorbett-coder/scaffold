/**
 * Log in (prompt §4.2). Google only for now. Sign in with Apple and email codes
 * are built next in phase 2 and must ship before any App Store build (Apple guideline 4.8).
 * Signing in with Google for the first time creates the account.
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { toFriendlyMessage } from '@/auth/errors';
import { signInWithGoogle } from '@/auth/google';
import { AppText } from '@/components/AppText';
import { ErrorNote } from '@/components/ErrorNote';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';
import { space } from '@/design/tokens';
import { reportError } from '@/lib/monitoring';

export default function Login() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function continueWithGoogle() {
    setBusy(true);
    setError(null);
    try {
      // On success the navigator swaps screens by itself once the session arrives.
      await signInWithGoogle();
    } catch (e) {
      reportError(e, { where: 'google sign-in' });
      setError(toFriendlyMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      footer={
        <>
          {error ? <ErrorNote message={error} /> : null}
          <PressButton
            label={busy ? 'Opening Google…' : 'Continue with Google'}
            onPress={() => void continueWithGoogle()}
            disabled={busy}
          />
          <PressButton label="Back" variant="secondary" onPress={() => router.back()} />
        </>
      }
    >
      <View style={styles.body}>
        <AppText variant="display" accessibilityRole="header">
          Log in
        </AppText>
        <AppText variant="bodyLarge" color="textMuted">
          Pick up where you left off. New here? Signing in creates your account.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, justifyContent: 'center', gap: space.md },
});
