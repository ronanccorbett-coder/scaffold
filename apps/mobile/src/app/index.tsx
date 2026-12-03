import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { PressButton } from '@/components/PressButton';
import { Screen } from '@/components/Screen';
import { space } from '@/design/tokens';

/**
 * Welcome screen (prompt §4.1). "Get started" starts a guest session and the
 * first lesson; guests and lessons aren't built yet, so it says so instead of
 * pretending. "I already have an account" opens Log in.
 */
export default function Welcome() {
  const [notBuiltYet, setNotBuiltYet] = useState(false);
  const showNotBuilt = () => setNotBuiltYet(true);

  return (
    <Screen
      footer={
        <>
          {notBuiltYet ? (
            <Card>
              <AppText accessibilityLiveRegion="polite">
                Not built yet. Guest mode and lessons arrive in later builds. For now, use &quot;I
                already have an account&quot; to sign in with Google.
              </AppText>
            </Card>
          ) : null}
          <PressButton label="Get started" onPress={showNotBuilt} />
          <PressButton
            label="I already have an account"
            variant="secondary"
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
