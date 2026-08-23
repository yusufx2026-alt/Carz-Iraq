import { useEffect } from 'react';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import { supabase } from '@/lib/supabase';
import { useAuthModalStore } from '@/stores/authModalStore';
import { useAuthStore } from '@/stores/authStore';
import { useGuestStore } from '@/stores/guestStore';

/**
 * getSession() can hang indefinitely rather than reject -- e.g. it silently
 * tries to refresh a stale persisted token over the network and that
 * request never settles on a flaky connection. Nothing else ever hides the
 * splash screen (see app/_layout.tsx), so a bare `await` here can freeze the
 * whole app on launch forever. Racing it against a timeout guarantees the
 * app always boots, worst case signed out.
 */
const SESSION_RESTORE_TIMEOUT_MS = 8000;

function getSessionWithTimeout() {
  return Promise.race([
    supabase.auth.getSession(),
    new Promise<{ data: { session: null } }>((resolve) => {
      setTimeout(() => resolve({ data: { session: null } }), SESSION_RESTORE_TIMEOUT_MS);
    }),
  ]);
}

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
    getSessionWithTimeout()
      .then(({ data }) => {
        setSession(data.session);
        setInitialized(true);

        if (data.session?.user?.id) {
          // Sync any guest-saved favorites into this customer account
          void useGuestStore.getState().syncGuestDataToCustomer(data.session.user.id).then(() => {
            void queryClient.invalidateQueries({ queryKey: queryKeys.favorites.all() });
          });
        }
      })
      .catch((error) => {
        // A corrupted/stale persisted session (e.g. leftover from a previous
        // build) must never leave the splash screen up forever -- fall back
        // to a signed-out state so the app can still boot.
        console.error('Failed to restore session', error);
        setSession(null);
        setInitialized(true);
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

