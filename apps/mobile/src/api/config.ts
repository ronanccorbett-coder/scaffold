/**
 * Remote switches from the app_config table (prompt §8). Anyone can read them.
 * Each switch is OFF unless the server says it's on, including while loading
 * or if the request fails.
 */
import { useQuery } from '@tanstack/react-query';

import { FriendlyError, NOT_CONNECTED } from '@/auth/errors';
import { supabase } from '@/lib/supabase';

export type AppConfig = {
  /** Shows the Shop and Me tabs (addendum F.9). */
  shopEnabled: boolean;
};

export function useAppConfig(): AppConfig {
  const { data } = useQuery({
    queryKey: ['app_config'],
    queryFn: async () => {
      if (!supabase) throw new FriendlyError(NOT_CONNECTED);
      const { data: rows, error } = await supabase
        .from('app_config')
        .select('key, value')
        .in('key', ['shop_enabled']);
      if (error) throw error;
      return Object.fromEntries(rows.map((r: { key: string; value: unknown }) => [r.key, r.value]));
    },
  });
  return { shopEnabled: data?.shop_enabled === true };
}
