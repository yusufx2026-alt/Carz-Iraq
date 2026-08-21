import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';

/**
 * Holds only the raw auth session (client/UI state: "are we logged in, as
 * whom"). The `profiles` row -- role, name, preferences -- is server state
 * and is fetched/cached with TanStack Query (see features/auth/useProfile.ts)
 * instead of being duplicated in here. Combine both through useAuth().
 *
 * The session itself is not persisted by this store: supabase-js already
 * persists it (via the LargeSecureStore adapter in lib/supabase) and
 * restores it on startup, which initializeAuthListener() below picks up.
 */
interface AuthState {
  session: Session | null;
  /** False until the first getSession()/onAuthStateChange callback has run. */
  isInitialized: boolean;
  /**
   * True only while app/(auth)/reset-password.tsx is actively handling a
   * recovery deep link. Exchanging the recovery code establishes a real
   * session (so `session` above goes non-null), which would otherwise make
   * the root layout's Stack.Protected guards immediately evict the user out
   * of the (auth) group before they can set a new password. The
   * reset-password screen is the sole owner of this flag: it sets it right
   * after a successful exchange and clears it (then signs out) once the
   * password is updated or the flow is abandoned.
   */
  isPasswordRecovery: boolean;
  setSession: (session: Session | null) => void;
  setInitialized: (initialized: boolean) => void;
  setPasswordRecovery: (isPasswordRecovery: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  isInitialized: false,
  isPasswordRecovery: false,
  setSession: (session) => set({ session }),
  setInitialized: (isInitialized) => set({ isInitialized }),
  setPasswordRecovery: (isPasswordRecovery) => set({ isPasswordRecovery }),
}));
