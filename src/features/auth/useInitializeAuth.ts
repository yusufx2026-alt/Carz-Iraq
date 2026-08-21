import { useEffect } from 'react';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import { supabase } from '@/lib/supabase';
import { useAuthModalStore } from '@/stores/authModalStore';
import { useAuthStore } from '@/stores/authStore';
import { useGuestStore } from '@/stores/guestStore';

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

      if (data.session?.user?.id) {
        // Sync any guest-saved favorites into this customer account
        void useGuestStore.getState().syncGuestDataToCustomer(data.session.user.id).then(() => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.favorites.all() });
        });
      }
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      setInitialized(true);
      // A different user may have just signed in -- drop any cached profile
      // from the previous session rather than briefly showing stale data.
      void queryClient.resetQueries({ queryKey: queryKeys.profile.me() });

      if (session?.user?.id) {
        // Sync guest data on SIGNED_IN
        void useGuestStore.getState().syncGuestDataToCustomer(session.user.id).then(() => {
          void queryClient.invalidateQueries({ queryKey: queryKeys.favorites.all() });
        });

        // Execute any pending action the user initiated as a guest before being prompted to sign in
        useAuthModalStore.getState().executePendingAction();
      }
    });

    return () => subscription.subscription.unsubscribe();
  }, [setSession, setInitialized]);
}

