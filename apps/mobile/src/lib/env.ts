/**
 * Public, build-time settings. Only EXPO_PUBLIC_* values reach the app bundle,
 * so nothing secret may ever go here (service-role keys stay server-side).
 * Values come from apps/mobile/.env locally and from EAS environment variables in builds.
 */
export type AppEnv = 'local' | 'staging' | 'production';

function readAppEnv(value: string | undefined): AppEnv {
  return value === 'staging' || value === 'production' ? value : 'local';
}

export const env = {
  appEnv: readAppEnv(process.env.EXPO_PUBLIC_APP_ENV),
  sentryDsn: process.env.EXPO_PUBLIC_SENTRY_DSN || undefined,
  posthogKey: process.env.EXPO_PUBLIC_POSTHOG_KEY || undefined,
  posthogHost: process.env.EXPO_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com',
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL || undefined,
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || undefined,
} as const;
