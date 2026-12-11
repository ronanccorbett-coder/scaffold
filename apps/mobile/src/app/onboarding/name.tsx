/** Sign-up question 1 of 2: first name, optional (prompt §4.1). */
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

import { useProfile, useUpdateProfile } from '@/api/profile';
import { toFriendlyMessage } from '@/auth/errors';
import { AppText } from '@/components/AppText';
import { ErrorNote } from '@/components/ErrorNote';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';
import { TextField } from '@/components/TextField';
import { space } from '@/design/tokens';

export default function NameQuestion() {
  const profile = useProfile();
  const update = useUpdateProfile();
  const [name, setName] = useState(profile.data?.first_name ?? '');
  const trimmed = name.trim();

  function next(firstName: string | null) {
    update.mutate({ first_name: firstName }, { onSuccess: () => router.push('/onboarding/age') });
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Screen
        footer={
          <>
            {update.isError ? <ErrorNote message={toFriendlyMessage(update.error)} /> : null}
            <PressButton
              label={update.isPending ? 'Saving…' : 'Continue'}
              disabled={update.isPending || trimmed.length === 0}
              onPress={() => next(trimmed)}
            />
            <PressButton
              label="Skip"
              variant="secondary"
              disabled={update.isPending}
              onPress={() => next(null)}
            />
          </>
        }
      >
        <View style={styles.body}>
          <AppText variant="title" accessibilityRole="header">
            What should we call you?
          </AppText>
          <TextField
            label="First name (optional)"
            value={name}
            onChangeText={setName}
            maxLength={50}
            autoComplete="given-name"
            textContentType="givenName"
            autoCapitalize="words"
            returnKeyType="done"
            onSubmitEditing={() => trimmed && next(trimmed)}
          />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  body: { flex: 1, justifyContent: 'center', gap: space.lg },
});
