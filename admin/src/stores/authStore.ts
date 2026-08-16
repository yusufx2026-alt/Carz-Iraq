import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';

/**
 * Holds only the raw auth session (client/UI state). The `profiles` row --
 * role, name, status -- is server state, fetched/cached with TanStack Query
 * (see features/auth/useProfile.ts) instead of being duplicated here.
 * Combine both through useAuth(). Same split as the mobile app's
 * src/stores/authStore.ts.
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
