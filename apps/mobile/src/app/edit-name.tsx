/** Change your first name (Account → Name). Optional: saving it empty clears it. */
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

export default function EditName() {
  const profile = useProfile();
  const update = useUpdateProfile();
  const [name, setName] = useState(profile.data?.first_name ?? '');
  const trimmed = name.trim();

  function save() {
    update.mutate(
      { first_name: trimmed.length > 0 ? trimmed : null },
      { onSuccess: () => router.back() },
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Screen
        footer={
          <>
            {update.isError ? (
              <ErrorNote
                message={toFriendlyMessage(
                  update.error,
                  "Your name wasn't saved. Give it another go.",
                )}
              />
            ) : null}
            <PressButton
              label={update.isPending ? 'Saving…' : 'Save'}
              disabled={update.isPending}
              onPress={save}
            />
            <PressButton
              label="Cancel"
              variant="secondary"
              disabled={update.isPending}
              onPress={() => router.back()}
            />
          </>
        }
      >
        <View style={styles.body}>
          <AppText variant="title" accessibilityRole="header">
            Your name
          </AppText>
          <TextField
            label="First name (optional)"
            value={name}
            onChangeText={setName}
            maxLength={50}
            autoComplete="given-name"
            textContentType="givenName"
            autoCapitalize="words"
            autoFocus
            returnKeyType="done"
            onSubmitEditing={save}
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
