/**
 * Sign-up question 2 of 2: "Are you 18 or over?" → profiles.is_adult (prompt §4.1).
 * Under-18s never see ads or sponsored content. Answering finishes sign-up.
 */
import { StyleSheet, View } from 'react-native';

import { useUpdateProfile } from '@/api/profile';
import { useAuth } from '@/auth/AuthProvider';
import { toFriendlyMessage } from '@/auth/errors';
import { AppText } from '@/components/AppText';
import { ErrorNote } from '@/components/ErrorNote';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';
import { space } from '@/design/tokens';
import { track } from '@/lib/analytics';

export default function AgeQuestion() {
  const { session } = useAuth();
  const update = useUpdateProfile();

  function answer(isAdult: boolean) {
    update.mutate(
      { is_adult: isAdult },
      {
        // The navigator moves on automatically once is_adult is saved.
        onSuccess: () =>
          track('signup_completed', { method: session?.user.app_metadata.provider ?? 'unknown' }),
      },
    );
  }

  return (
    <Screen
      footer={
        <>
          {update.isError ? <ErrorNote message={toFriendlyMessage(update.error)} /> : null}
          <PressButton label="Yes" disabled={update.isPending} onPress={() => answer(true)} />
          <PressButton
            label="No"
            variant="secondary"
            disabled={update.isPending}
            onPress={() => answer(false)}
          />
        </>
      }
    >
      <View style={styles.body}>
        <AppText variant="title" accessibilityRole="header">
          Are you 18 or over?
        </AppText>
        <AppText color="textMuted">
          We ask so we only show age-appropriate stuff. Everyone gets the same lessons.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, justifyContent: 'center', gap: space.md },
});
