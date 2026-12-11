/**
 * Account (prompt §4.6). Opened from the settings button on Learn, or from Me
 * when the shop is on.
 * - Guests: "Save your progress" with Google (keeps their XP and streak).
 * - Signed in: how they signed in, and Log out.
 * - Everyone: name, 18+ answer, Delete account.
 * Reminders, plan and privacy links arrive with their phases (5, 6, 7) and
 * aren't shown until they work.
 */
import { router } from 'expo-router';
import { CaretRightIcon } from 'phosphor-react-native';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useProfile } from '@/api/profile';
import { useAuth } from '@/auth/AuthProvider';
import { toFriendlyMessage } from '@/auth/errors';
import { signInWithGoogle } from '@/auth/google';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { ErrorNote } from '@/components/ErrorNote';
import { PressButton } from '@/components/PressButton';
import { useTheme } from '@/design/theme';
import { border, iconSize, minTapTarget, radius, space } from '@/design/tokens';
import { reportError } from '@/lib/monitoring';

const providerNames: Record<string, string> = {
  google: 'Google',
  apple: 'Apple',
  email: 'Email code',
};

export default function Account() {
  const { colors } = useTheme();
  const { session, isGuest, signOut, deleteAccount } = useAuth();
  const { data: profile } = useProfile();
  const [busy, setBusy] = useState<'save' | 'delete' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const providers = (session?.user.app_metadata.providers as string[] | undefined) ?? [];
  const provider = providers.find((p) => p !== 'anonymous');

  async function saveProgress() {
    setBusy('save');
    setError(null);
    try {
      await signInWithGoogle('link');
    } catch (e) {
      reportError(e, { where: 'save progress (link Google)' });
      setError(toFriendlyMessage(e));
    } finally {
      setBusy(null);
    }
  }

  function confirmDelete() {
    Alert.alert(
      'Delete your account?',
      'This permanently deletes your progress, XP and streak. You can’t undo it.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => void runDelete() },
      ],
    );
  }

  async function runDelete() {
    setBusy('delete');
    setError(null);
    try {
      // On success the user is signed out and the navigator returns to Welcome.
      await deleteAccount();
    } catch (e) {
      reportError(e, { where: 'delete account' });
      setError(
        toFriendlyMessage(e, "Your account wasn't deleted. Check your signal and try again."),
      );
      setBusy(null);
    }
  }

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.root, { backgroundColor: colors.base }]}
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <AppText variant="display" accessibilityRole="header">
          {profile?.first_name ? `Kia ora, ${profile.first_name}` : 'Kia ora'}
        </AppText>

        {error ? <ErrorNote message={error} /> : null}

        {isGuest ? (
          <Card>
            <AppText weight="headline">You&apos;re using Scaffold as a guest</AppText>
            <AppText color="textMuted">
              Save your progress with Google so you keep your streak and XP if you change phones.
            </AppText>
            <PressButton
              label={busy === 'save' ? 'Opening Google…' : 'Save with Google'}
              disabled={busy !== null}
              onPress={() => void saveProgress()}
            />
          </Card>
        ) : (
          <Card>
            <AppText color="textMuted">Signed in with</AppText>
            <AppText weight="headline">{providerNames[provider ?? ''] ?? 'Unknown'}</AppText>
            {session?.user.email ? <AppText>{session.user.email}</AppText> : null}
          </Card>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Name: ${profile?.first_name ?? 'not set'}. Change`}
          onPress={() => router.push('/edit-name')}
          style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <AppText color="textMuted">Name</AppText>
          <AppText weight="headline" style={styles.rowValue}>
            {profile?.first_name ?? 'Not set'}
          </AppText>
          <CaretRightIcon weight="bold" size={iconSize.sm} color={colors.textMuted} />
        </Pressable>

        <Card>
          <AppText color="textMuted">18 or over</AppText>
          <AppText weight="headline">{profile?.is_adult ? 'Yes' : 'No'}</AppText>
        </Card>

        {isGuest ? null : (
          <PressButton
            label="Log out"
            variant="secondary"
            disabled={busy !== null}
            onPress={() => void signOut()}
          />
        )}
        <PressButton
          label={busy === 'delete' ? 'Deleting…' : 'Delete account'}
          variant="incorrect"
          disabled={busy !== null}
          accessibilityHint="Asks you to confirm first"
          onPress={confirmDelete}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { padding: space.lg, gap: space.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: minTapTarget,
    paddingHorizontal: space.md,
    borderRadius: radius.lg,
    borderWidth: border.width,
    borderBottomWidth: border.bottomWidth,
  },
  rowValue: { flex: 1, textAlign: 'right' },
});
