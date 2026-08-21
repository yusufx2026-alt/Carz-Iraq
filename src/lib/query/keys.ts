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
    byIds: (carIds: string[]) => ['cars', 'by-ids', carIds] as const,
    similar: (carId: string) => ['cars', 'similar', carId] as const,
    dealerList: (showroomIds: string[], status: string, query: string) =>
      ['cars', 'dealer-list', showroomIds, status, query] as const,
  },
  showrooms: {
    all: () => ['showrooms'] as const,
    list: <TFilters extends object>(filters?: TFilters) =>
      ['showrooms', 'list', filters ?? {}] as const,
    detail: (showroomId: string) => ['showrooms', 'detail', showroomId] as const,
    branches: (showroomId: string) => ['showrooms', showroomId, 'branches'] as const,
    allBranches: (showroomId: string) => ['showrooms', showroomId, 'all-branches'] as const,
  },
  showroomStaff: {
    all: () => ['showroomStaff'] as const,
    list: (showroomId: string) => ['showroomStaff', 'list', showroomId] as const,
    myPendingInvites: (profileId: string) =>
      ['showroomStaff', 'my-pending-invites', profileId] as const,
  },
  catalog: {
    brands: () => ['catalog', 'brands'] as const,
    models: (brandId?: string) => ['catalog', 'models', brandId ?? 'all'] as const,
    features: () => ['catalog', 'features'] as const,
  },
  favorites: {
    all: () => ['favorites'] as const,
<<<<<<< HEAD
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
=======
    isFavorited: (carId: string) => ['favorites', 'is-favorited', carId] as const,
  },
  comparisons: {
    all: () => ['comparisons'] as const,
    isInComparison: (carId: string) => ['comparisons', 'is-in-comparison', carId] as const,
  },
  conversations: {
    all: () => ['conversations'] as const,
    list: (participantId: string) => ['conversations', 'list', participantId] as const,
    showroomList: (showroomIds: string[]) =>
      ['conversations', 'showroom-list', showroomIds] as const,
    detail: (conversationId: string) => ['conversations', 'detail', conversationId] as const,
    messages: (conversationId: string) => ['conversations', conversationId, 'messages'] as const,
  },
  appointments: {
    all: () => ['appointments'] as const,
    myList: (customerId: string) => ['appointments', 'my-list', customerId] as const,
    detail: (appointmentId: string) => ['appointments', 'detail', appointmentId] as const,
    availability: (branchId: string, date: string, type: string) =>
      ['appointments', 'availability', branchId, date, type] as const,
    bookingWindow: () => ['appointments', 'booking-window'] as const,
    showroomList: (showroomIds: string[]) =>
      ['appointments', 'showroom-list', showroomIds] as const,
    showroomUpcoming: (showroomIds: string[]) =>
      ['appointments', 'showroom-upcoming', showroomIds] as const,
    dealerDetail: (appointmentId: string) =>
      ['appointments', 'dealer-detail', appointmentId] as const,
  },
  notifications: {
    all: () => ['notifications'] as const,
    list: (category: string) => ['notifications', 'list', category] as const,
    unreadCount: (disabledCategories: string) =>
      ['notifications', 'unread-count', disabledCategories] as const,
  },
  home: {
    all: () => ['home'] as const,
    promotions: () => ['home', 'promotions'] as const,
    popularBrands: () => ['home', 'popular-brands'] as const,
    featured: () => ['home', 'featured'] as const,
    newArrivals: () => ['home', 'new-arrivals'] as const,
    nearbyShowrooms: (governorate: string) => ['home', 'nearby-showrooms', governorate] as const,
    recommended: (governorate: string, brandIds: string[]) =>
      ['home', 'recommended', governorate, brandIds] as const,
  },
  dealerContext: {
    showroomIds: (profileId: string) => ['dealerContext', 'showroomIds', profileId] as const,
    canManage: (profileId: string, showroomId: string) =>
      ['dealerContext', 'canManage', profileId, showroomId] as const,
  },
  dealerApplication: {
    mine: (ownerId: string) => ['dealerApplication', 'mine', ownerId] as const,
  },
  dealerHome: {
    all: () => ['dealerHome'] as const,
    kpis: (showroomIds: string[]) => ['dealerHome', 'kpis', showroomIds] as const,
    performance: (showroomIds: string[]) => ['dealerHome', 'performance', showroomIds] as const,
    activity: (showroomIds: string[]) => ['dealerHome', 'activity', showroomIds] as const,
  },
  subscriptions: {
    all: () => ['subscriptions'] as const,
    summary: (showroomId: string) => ['subscriptions', 'summary', showroomId] as const,
    plans: () => ['subscriptions', 'plans'] as const,
    payments: (showroomId: string) => ['subscriptions', 'payments', showroomId] as const,
  },
  showroomsById: {
    list: (showroomIds: string[]) => ['showroomsById', 'list', showroomIds] as const,
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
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
  dealerAnalytics: {
    all: () => ['dealerAnalytics'] as const,
    vehicles: (showroomIds: string[]) => ['dealerAnalytics', 'vehicles', showroomIds] as const,
    appointments: (showroomIds: string[]) =>
      ['dealerAnalytics', 'appointments', showroomIds] as const,
    carRequests: (showroomIds: string[]) =>
      ['dealerAnalytics', 'car-requests', showroomIds] as const,
  },
} as const;
