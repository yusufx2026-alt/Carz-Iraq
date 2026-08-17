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
  },
  comparisons: {
    all: () => ['comparisons'] as const,
  },
  conversations: {
    all: () => ['conversations'] as const,
    detail: (conversationId: string) => ['conversations', 'detail', conversationId] as const,
    messages: (conversationId: string) => ['conversations', conversationId, 'messages'] as const,
  },
  appointments: {
    all: () => ['appointments'] as const,
  },
  notifications: {
    all: () => ['notifications'] as const,
    unreadCount: () => ['notifications', 'unread-count'] as const,
  },
  dealerContext: {
    showroomIds: (profileId: string) => ['dealerContext', 'showroomIds', profileId] as const,
  },
  carRequests: {
    all: () => ['carRequests'] as const,
    myList: (tab: string) => ['carRequests', 'my-list', tab] as const,
    dealerList: (showroomIds: string[], tab: string) =>
      ['carRequests', 'dealer-list', showroomIds, tab] as const,
    detail: (requestId: string) => ['carRequests', 'detail', requestId] as const,
    similar: (brandId: string, modelId: string) =>
      ['carRequests', 'similar', brandId, modelId] as const,
    respondableVehicles: (showroomIds: string[]) =>
      ['carRequests', 'respondable-vehicles', showroomIds] as const,
  },
} as const;
