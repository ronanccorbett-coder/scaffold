import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/auth/AuthProvider';
import { toFriendlyMessage } from '@/auth/errors';
import { AppText } from '@/components/AppText';
import { ErrorNote } from '@/components/ErrorNote';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';
import { space } from '@/design/tokens';
import { reportError } from '@/lib/monitoring';

/**
 * Welcome screen (prompt §4.1).
 * "Get started" creates a guest account straight away: no sign-up form. Guests
 * answer the two quick questions, then land on Learn, and can save their progress
 * with Google later (Account). "I already have an account" opens Log in.
 */
export default function Welcome() {
  const { startAsGuest } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function getStarted() {
    setBusy(true);
    setError(null);
    try {
      // On success the navigator moves on by itself (the user is now signed in).
      await startAsGuest();
    } catch (e) {
      reportError(e, { where: 'start as guest' });
      setError(toFriendlyMessage(e, "Couldn't get you started. Give it another go."));
      setBusy(false);
    }
  }

  return (
    <Screen
      footer={
        <>
          {error ? <ErrorNote message={error} /> : null}
          <PressButton
            label={busy ? 'Getting started…' : 'Get started'}
            disabled={busy}
            onPress={() => void getStarted()}
          />
          <PressButton
            label="I already have an account"
            variant="secondary"
            disabled={busy}
            onPress={() => router.push('/login')}
          />
        </>
      }
    >
      <View style={styles.hero}>
        <AppText variant="display" align="center" accessibilityRole="header">
          SCAFFOLD
        </AppText>
        <AppText variant="bodyLarge" align="center" color="textMuted">
          Money skills for the trades. 3 minutes a day.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md },
});
