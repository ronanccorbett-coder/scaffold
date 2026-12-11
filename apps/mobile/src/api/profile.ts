/**
 * The signed-in user's profile row (supabase/migrations: public.profiles).
 * Row level security means these queries can only ever see the user's own row.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/auth/AuthProvider';
import { FriendlyError, NOT_CONNECTED } from '@/auth/errors';
import { supabase } from '@/lib/supabase';

export type Profile = {
  id: string;
  first_name: string | null;
  is_adult: boolean | null;
  timezone: string;
  reminder_mode: 'surprise' | 'fixed' | 'off';
  reminder_time: string | null;
};

export type ProfileChanges = Partial<Pick<Profile, 'first_name' | 'is_adult' | 'timezone'>>;

const profileKey = (userId: string | undefined) => ['profile', userId] as const;

export function useProfile() {
  const { session } = useAuth();
  const userId = session?.user.id;
  return useQuery({
    queryKey: profileKey(userId),
    enabled: Boolean(userId),
    queryFn: async (): Promise<Profile> => {
      if (!supabase) throw new FriendlyError(NOT_CONNECTED);
      const { data, error } = await supabase
        .from('profiles')
        .select('id, first_name, is_adult, timezone, reminder_mode, reminder_time')
        .single<Profile>();
      if (error) throw error;
      return data;
    },
  });
}

export function useUpdateProfile() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const userId = session?.user.id;
  return useMutation({
    mutationFn: async (changes: ProfileChanges): Promise<Profile> => {
      if (!supabase || !userId) throw new FriendlyError(NOT_CONNECTED);
      const { data, error } = await supabase
        .from('profiles')
        .update(changes)
        .eq('id', userId)
        .select('id, first_name, is_adult, timezone, reminder_mode, reminder_time')
        .single<Profile>();
      if (error) throw error;
      return data;
    },
    onSuccess: (profile) => queryClient.setQueryData(profileKey(userId), profile),
  });
}
