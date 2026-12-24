import { createContext, use, useCallback, useEffect, useState, type PropsWithChildren } from 'react';

import { useSession } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import type { NewRoom, SurveyAnswers } from '@/lib/survey';

// 'idle' = signed out, nothing to load.
type ProfileStatus = 'idle' | 'loading' | 'error' | 'ready';

type ProfileContextValue = {
  status: ProfileStatus;
  // Only meaningful when status is 'ready'. No profile row yet counts as not onboarded.
  onboarded: boolean;
  // Re-reads the profile. Silent = keep the current screen while it loads.
  refresh: (opts?: { silent?: boolean }) => Promise<void>;
};

const ProfileContext = createContext<ProfileContextValue>({
  status: 'idle',
  onboarded: false,
  refresh: async () => {},
});

type LoadedProfile = {
  // Who this answer is for, so a new sign-in reads as loading until that user's
  // profile arrives, and a late answer for a previous user is ignored.
  userId: string;
  status: 'loading' | 'error' | 'ready';
  onboarded: boolean;
};

// Never throws: any failure becomes 'error', so the splash can't hang on 'loading'.
async function fetchProfile(userId: string): Promise<LoadedProfile> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('onboarded_at')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) return { userId, status: 'error', onboarded: false };
    return { userId, status: 'ready', onboarded: !!data?.onboarded_at };
  } catch {
    return { userId, status: 'error', onboarded: false };
  }
}

export function ProfileProvider({ children }: PropsWithChildren) {
  const { session } = useSession();
  // Key on the user id, not the session: token refreshes swap the session object
  // and shouldn't trigger a reload.
  const userId = session?.user.id ?? null;
  const [loaded, setLoaded] = useState<LoadedProfile | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    fetchProfile(userId).then((result) => {
      if (!cancelled) setLoaded(result);
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const refresh = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!userId) return;
      if (!opts?.silent) setLoaded({ userId, status: 'loading', onboarded: false });
      const result = await fetchProfile(userId);
      setLoaded((prev) => (prev === null || prev.userId === userId ? result : prev));
    },
    [userId],
  );

  const current = loaded?.userId === userId ? loaded : null;
  const status: ProfileStatus = !userId ? 'idle' : (current?.status ?? 'loading');
  const onboarded = current?.onboarded ?? false;

  return <ProfileContext value={{ status, onboarded, refresh }}>{children}</ProfileContext>;
}

export function useProfile() {
  return use(ProfileContext);
}

// Saves the survey and creates the rooms in one database transaction
// (see complete_onboarding in supabase/migrations).
export async function completeOnboarding(answers: SurveyAnswers, rooms: NewRoom[]) {
  const { error } = await supabase.rpc('complete_onboarding', {
    p_survey: answers,
    p_timezone: deviceTimeZone(),
    p_rooms: rooms,
  });
  if (error) throw error;
}

function deviceTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}
