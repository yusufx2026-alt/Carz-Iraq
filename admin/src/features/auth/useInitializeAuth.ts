import { useEffect } from 'react';

import { queryClient } from '@/lib/queryClient';
import { queryKeys } from '@/lib/queryKeys';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';

/**
 * Mounted once at the app root. Loads whatever session Supabase already has
 * persisted (via the safeStorage-backed adapter in lib/secureStorageAdapter.ts)
 * and subscribes to future auth changes.
 */
export function useInitializeAuth() {
  const setSession = useAuthStore((state) => state.setSession);
  const setInitialized = useAuthStore((state) => state.setInitialized);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setInitialized(true);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setInitialized(true);
      void queryClient.resetQueries({ queryKey: queryKeys.profile.me() });
    });

    return () => subscription.subscription.unsubscribe();
  }, [setSession, setInitialized]);
}
