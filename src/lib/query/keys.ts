/**
 * Centralized TanStack Query key factory. Keeping every feature's keys here
 * (instead of each hook inventing its own array) makes cache invalidation
 * safe: `queryClient.invalidateQueries({ queryKey: queryKeys.cars.all })`
 * reliably matches every query that hook created, including filtered/paged
 * variants, because they all share the same root tuple.
 */
export const queryKeys = {
  profile: {
    me: () => ['profile', 'me'] as const,
  },
  cars: {
    all: () => ['cars'] as const,
    list: <TFilters extends object>(filters?: TFilters) => ['cars', 'list', filters ?? {}] as const,
    detail: (carId: string) => ['cars', 'detail', carId] as const,
  },
  showrooms: {
    all: () => ['showrooms'] as const,
    list: <TFilters extends object>(filters?: TFilters) =>
      ['showrooms', 'list', filters ?? {}] as const,
    detail: (showroomId: string) => ['showrooms', 'detail', showroomId] as const,
    branches: (showroomId: string) => ['showrooms', showroomId, 'branches'] as const,
  },
  catalog: {
    brands: () => ['catalog', 'brands'] as const,
    models: (brandId?: string) => ['catalog', 'models', brandId ?? 'all'] as const,
    features: () => ['catalog', 'features'] as const,
  },
  favorites: {
    all: () => ['favorites'] as const,
    list: (profileId: string) => ['favorites', 'list', profileId] as const,
    isFavorite: (profileId: string, carId: string) => ['favorites', 'check', profileId, carId] as const,
  },
  notifications: {
    all: () => ['notifications'] as const,
    list: (profileId: string) => ['notifications', 'list', profileId] as const,
    unreadCount: () => ['notifications', 'unread-count'] as const,
  },
  dealerContext: {
    showroomIds: (profileId: string) => ['dealerContext', 'showroomIds', profileId] as const,
    dashboardStats: (showroomId: string) => ['dealerContext', 'dashboardStats', showroomId] as const,
    subscription: (showroomId: string) => ['dealerContext', 'subscription', showroomId] as const,
    invoices: (showroomId: string) => ['dealerContext', 'invoices', showroomId] as const,
    analytics: (showroomId: string) => ['dealerContext', 'analytics', showroomId] as const,
  },
  carRequests: {
    all: () => ['carRequests'] as const,
    myRequests: (customerId: string, tab?: string) =>
      ['carRequests', 'myRequests', customerId, tab ?? 'all'] as const,
    matchedRequests: (showroomIds: string[], tab?: string) =>
      ['carRequests', 'matched', showroomIds, tab ?? 'all'] as const,
    detail: (requestId: string) => ['carRequests', 'detail', requestId] as const,
    responses: (requestId: string) => ['carRequests', requestId, 'responses'] as const,
  },
  heroCarousel: {
    all: () => ['heroCarousel'] as const,
    active: (locale?: string) => ['heroCarousel', 'active', locale ?? 'en'] as const,
  },
} as const;
