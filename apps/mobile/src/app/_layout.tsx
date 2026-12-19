import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { useProfile, useUpdateProfile } from '@/api/profile';
import { AuthProvider, useAuth } from '@/auth/AuthProvider';
import { toFriendlyMessage } from '@/auth/errors';
import { StatusScreen } from '@/components/StatusScreen';
import { fontAssets } from '@/design/fonts';
import { ThemeProvider, useTheme } from '@/design/theme';
import { initAnalytics, track } from '@/lib/analytics';
import { deviceTimezone } from '@/lib/device';
import { initMonitoring, reportError, wrapRoot } from '@/lib/monitoring';

initMonitoring();
initAnalytics();
void SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 2, staleTime: 60_000 } },
});

/**
 * Decides which screens exist right now:
 * - signed out → Welcome and Log in
 * - signed in, hasn't answered the sign-up questions → the two questions
 * - signed in and set up → the tabs (Learn, plus Shop and Me when the shop is on),
 *   with Account and Streak details on top
 */
function Navigator() {
  const { colors, mode } = useTheme();
  const { session, loading, signOut } = useAuth();
  const profile = useProfile();
  const updateProfile = useUpdateProfile();
  const { mutate: saveProfile } = updateProfile;

  // Keep the stored timezone in step with the phone (streak days use it, prompt §6).
  const storedTimezone = profile.data?.timezone;
  useEffect(() => {
    const tz = deviceTimezone();
    if (storedTimezone && tz && tz !== storedTimezone) saveProfile({ timezone: tz });
  }, [storedTimezone, saveProfile]);

  useEffect(() => {
    if (!loading) void SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return null;

  const signedIn = Boolean(session);
  if (signedIn && profile.isPending) return <StatusScreen kind="loading" />;
  if (signedIn && profile.isError) {
    return (
      <StatusScreen
        kind="error"
        message={toFriendlyMessage(profile.error)}
        onRetry={() => void profile.refetch()}
        onSecondary={{ label: 'Log out', onPress: () => void signOut() }}
      />
    );
  }
  const needsQuestions = signedIn && profile.data?.is_adult == null;

  return (
    <>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.base } }}>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="index" />
          <Stack.Screen name="login" />
        </Stack.Protected>
        <Stack.Protected guard={needsQuestions}>
          <Stack.Screen name="onboarding/name" />
          <Stack.Screen name="onboarding/age" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !needsQuestions}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="account"
            options={{
              headerShown: true,
              title: 'Account',
              headerBackTitle: 'Back',
              headerTintColor: colors.text,
              headerStyle: { backgroundColor: colors.base },
              headerShadowVisible: false,
            }}
          />
          <Stack.Screen name="streak" options={{ presentation: 'modal' }} />
          <Stack.Screen name="edit-name" options={{ presentation: 'modal' }} />
          <Stack.Screen
            name="lesson/[id]"
            options={{ presentation: 'fullScreenModal', gestureEnabled: false }}
          />
        </Stack.Protected>
      </Stack>
    </>
  );
}

function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);

  useEffect(() => {
    if (fontError) reportError(fontError, { where: 'font loading' });
    if (fontsLoaded || fontError) track('app_open');
  }, [fontsLoaded, fontError]);

  // If fonts fail, carry on with system fonts rather than leaving the user on the splash screen.
  if (!fontsLoaded && !fontError) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ThemeProvider>
          <Navigator />
        </ThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default wrapRoot(RootLayout);
