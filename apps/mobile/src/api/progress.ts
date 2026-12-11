/**
 * The signed-in user's XP and streak, worked out on the server
 * (supabase/migrations: get_my_progress). The app never calculates these itself.
 */
import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/auth/AuthProvider';
import { FriendlyError, NOT_CONNECTED } from '@/auth/errors';
import { supabase } from '@/lib/supabase';

export type Progress = {
  xpTotal: number;
  /** The streak that's true today, in the user's timezone. */
  currentStreak: number;
  longestStreak: number;
  freezesHeld: number;
  doneToday: boolean;
};

type ProgressRow = {
  xp_total: number;
  current_streak: number;
  longest_streak: number;
  freezes_held: number;
  done_today: boolean;
};

export function useProgress() {
  const { session } = useAuth();
  const userId = session?.user.id;
  return useQuery({
    queryKey: ['progress', userId],
    enabled: Boolean(userId),
    queryFn: async (): Promise<Progress> => {
      if (!supabase) throw new FriendlyError(NOT_CONNECTED);
      const { data, error } = await supabase.rpc('get_my_progress').single<ProgressRow>();
      if (error) throw error;
      return {
        xpTotal: data.xp_total,
        currentStreak: data.current_streak,
        longestStreak: data.longest_streak,
        freezesHeld: data.freezes_held,
        doneToday: data.done_today,
      };
    },
  });
}
