import { useEffect } from 'react';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';

/**
 * Mounted once in the root layout. Loads whatever session Supabase already
 * has persisted (see lib/supabase/secure-store.ts) and subscribes to future
 * auth changes, keeping authStore as the single source of truth for
 * "session" everywhere else in the app.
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
      // A different user may have just signed in -- drop any cached profile
      // from the previous session rather than briefly showing stale data.
      void queryClient.resetQueries({ queryKey: queryKeys.profile.me() });
    });

    return () => subscription.subscription.unsubscribe();
  }, [setSession, setInitialized]);
}
