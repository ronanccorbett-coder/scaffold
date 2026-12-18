/** Public settings (safe in the browser). Row Level Security protects the data. */
export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
  /** 'local' | 'staging' | 'production', shown as a banner so nobody edits the wrong one. */
  appEnv: process.env.NEXT_PUBLIC_APP_ENV ?? 'local',
};

export function assertConfigured(): void {
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    throw new Error(
      'Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (see apps/admin/.env.example).',
    );
  }
}
