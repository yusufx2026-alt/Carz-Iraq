import { isSuperAdminRole, type UserRole } from '@/constants/roles';
import { useAuthStore } from '@/stores/authStore';

import { useProfile } from './useProfile';

export interface UseAuthResult {
  isLoading: boolean;
  isAuthenticated: boolean;
  userId: string | null;
  email: string | null;
  profile: ReturnType<typeof useProfile>['data'];
  role: UserRole | null;
  isSuperAdmin: boolean;
}

/**
 * The one hook screens should use to answer "who is logged in, and are they
 * allowed to be here" -- combines the raw session (authStore, client state)
 * with the profiles row (useProfile, server state). `isSuperAdmin` is what
 * the root route guard uses to deny a correctly-authenticated but
 * insufficiently-privileged account (e.g. a plain ADMIN or DEALER_OWNER who
 * signed in with valid credentials) rather than letting them see any admin
 * screen at all.
 */
export function useAuth(): UseAuthResult {
  const session = useAuthStore((state) => state.session);
  const isAuthInitialized = useAuthStore((state) => state.isInitialized);
  const profileQuery = useProfile();

  const isAuthenticated = !!session;
  const isLoading = !isAuthInitialized || (isAuthenticated && profileQuery.isPending);

  return {
    isLoading,
    isAuthenticated,
    userId: session?.user.id ?? null,
    email: session?.user.email ?? null,
    profile: profileQuery.data,
    role: profileQuery.data?.role ?? null,
    isSuperAdmin: isSuperAdminRole(profileQuery.data?.role),
  };
}
