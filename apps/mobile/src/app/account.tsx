/**
 * Account (prompt §4.6), early version: who you're signed in as, and Log out.
 * Opened from the settings button on Learn, or from Me when the shop is on.
 * Name editing, reminders, plan, privacy links and Delete account are added
 * later in phase 2; this screen doesn't show them until they work.
 */
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useProfile } from '@/api/profile';
import { useAuth } from '@/auth/AuthProvider';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { PressButton } from '@/components/PressButton';
import { useTheme } from '@/design/theme';
import { space } from '@/design/tokens';

const providerNames: Record<string, string> = {
  google: 'Google',
  apple: 'Apple',
  email: 'Email code',
};

export default function Account() {
  const { colors } = useTheme();
  const { session, signOut } = useAuth();
  const { data: profile } = useProfile();
  const provider = session?.user.app_metadata.provider as string | undefined;

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.root, { backgroundColor: colors.base }]}
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <AppText variant="display" accessibilityRole="header">
          {profile?.first_name ? `Kia ora, ${profile.first_name}` : 'Kia ora'}
        </AppText>
        <AppText color="textMuted">You&apos;re signed in.</AppText>

        <Card>
          <AppText color="textMuted">Signed in with</AppText>
          <AppText weight="headline">{providerNames[provider ?? ''] ?? 'Unknown'}</AppText>
          {session?.user.email ? <AppText>{session.user.email}</AppText> : null}
        </Card>

        <Card>
          <AppText color="textMuted">18 or over</AppText>
          <AppText weight="headline">{profile?.is_adult ? 'Yes' : 'No'}</AppText>
        </Card>

        <PressButton label="Log out" variant="secondary" onPress={() => void signOut()} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { padding: space.lg, gap: space.md },
});
