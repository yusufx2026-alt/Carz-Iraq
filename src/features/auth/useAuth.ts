import { isDealerRole, roleToAppArea, type UserRole } from '@/constants/roles';
import { useAuthStore } from '@/stores/authStore';

import { useProfile } from './useProfile';

export interface UseAuthResult {
  isLoading: boolean;
  isAuthenticated: boolean;
  isGuest: boolean;
  isCustomer: boolean;
  isDealer: boolean;
  isSuperAdmin: boolean;
  userId: string | null;
  email: string | null;
  profile: ReturnType<typeof useProfile>['data'];
  role: UserRole | null;
  appArea: 'customer' | 'dealer' | 'admin' | null;
  /** True while a password-recovery deep link is being handled -- see authStore.ts. */
  isPasswordRecovery: boolean;
}

/**
 * The one hook screens should use to answer "who is logged in, as what
 * role" -- combines the raw session (authStore, client state) with the
 * profiles row (useProfile, server state) instead of every screen doing
 * both lookups separately.
 */
export function useAuth(): UseAuthResult {
  const session = useAuthStore((state) => state.session);
  const isAuthInitialized = useAuthStore((state) => state.isInitialized);
  const isPasswordRecovery = useAuthStore((state) => state.isPasswordRecovery);
  const profileQuery = useProfile();

  const isAuthenticated = !!session;
  // Auth is "loading" until the initial session check has run, and then
  // (only while authenticated) until the profile/role has loaded too --
  // role-based redirects must never fire on a still-unknown role.
  const isLoading = !isAuthInitialized || (isAuthenticated && profileQuery.isPending);

  const role = (profileQuery.data?.role as UserRole) ?? null;
  const isGuest = !isLoading && !isAuthenticated;
  const isCustomer = isAuthenticated && role === 'CUSTOMER';
  const isDealer = isAuthenticated && isDealerRole(role);
  const isSuperAdmin = isAuthenticated && role === 'SUPER_ADMIN';

  return {
    isLoading,
    isAuthenticated,
    isGuest,
    isCustomer,
    isDealer,
    isSuperAdmin,
    userId: session?.user.id ?? null,
    email: session?.user.email ?? null,
    profile: profileQuery.data,
    role,
    appArea: profileQuery.data ? roleToAppArea(profileQuery.data.role as UserRole) : null,
    isPasswordRecovery,
  };
}

