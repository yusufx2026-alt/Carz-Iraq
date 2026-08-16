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
  setSession: (session: Session | null) => void;
  setInitialized: (initialized: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  isInitialized: false,
  setSession: (session) => set({ session }),
  setInitialized: (isInitialized) => set({ isInitialized }),
}));
