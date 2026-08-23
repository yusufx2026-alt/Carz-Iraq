/**
 * Centralized TanStack Query key factory, same convention as the mobile
 * app's src/lib/query/keys.ts -- every feature's keys live here so
 * `queryClient.invalidateQueries({ queryKey: queryKeys.users.all })`
 * reliably matches every query that feature created, filtered/paged
 * variants included.
 */
export const queryKeys = {
  profile: {
    me: () => ['profile', 'me'] as const,
  },
  dashboard: {
    stats: () => ['dashboard', 'stats'] as const,
  },
  users: {
    all: () => ['users'] as const,
    list: <TFilters extends object>(filters?: TFilters) =>
      ['users', 'list', filters ?? {}] as const,
    stats: () => ['users', 'stats'] as const,
    detail: (userId: string) => ['users', 'detail', userId] as const,
    activity: (userId: string) => ['users', userId, 'activity'] as const,
    relations: (userId: string) => ['users', userId, 'relations'] as const,
  },
  dealers: {
    all: () => ['dealers'] as const,
    list: <TFilters extends object>(filters?: TFilters) =>
      ['dealers', 'list', filters ?? {}] as const,
    stats: () => ['dealers', 'stats'] as const,
    detail: (dealerId: string) => ['dealers', 'detail', dealerId] as const,
    showrooms: (dealerId: string) => ['dealers', dealerId, 'showrooms'] as const,
    branches: (showroomIds: string[]) => ['dealers', 'branches', showroomIds] as const,
    staff: (showroomIds: string[]) => ['dealers', 'staff', showroomIds] as const,
    vehicleCounts: (showroomIds: string[]) => ['dealers', 'vehicle-counts', showroomIds] as const,
    appointmentCounts: (showroomIds: string[]) =>
      ['dealers', 'appointment-counts', showroomIds] as const,
    activity: (dealerId: string, showroomIds: string[]) =>
      ['dealers', dealerId, 'activity', showroomIds] as const,
  },
  vehicles: {
    all: () => ['vehicles'] as const,
    list: <TFilters extends object>(filters?: TFilters) =>
      ['vehicles', 'list', filters ?? {}] as const,
    stats: () => ['vehicles', 'stats'] as const,
    detail: (carId: string) => ['vehicles', 'detail', carId] as const,
    activity: (carId: string) => ['vehicles', carId, 'activity'] as const,
  },
  reports: {
    all: () => ['reports'] as const,
    list: <TFilters extends object>(filters?: TFilters) =>
      ['reports', 'list', filters ?? {}] as const,
    stats: () => ['reports', 'stats'] as const,
    detail: (reportId: string) => ['reports', 'detail', reportId] as const,
    entityPreview: (targetType: string, targetId: string) =>
      ['reports', 'entity-preview', targetType, targetId] as const,
    notes: (reportId: string) => ['reports', reportId, 'notes'] as const,
    activity: (reportId: string) => ['reports', reportId, 'activity'] as const,
    assignableAdmins: () => ['reports', 'assignable-admins'] as const,
  },
  notifications: {
    all: () => ['notifications'] as const,
    list: <TFilters extends object>(filters?: TFilters) =>
      ['notifications', 'list', filters ?? {}] as const,
    stats: () => ['notifications', 'stats'] as const,
    unreadCount: () => ['notifications', 'unread-count'] as const,
    systemList: (page: number) => ['notifications', 'system', page] as const,
  },
  activity: {
    all: () => ['activity'] as const,
    list: <TFilters extends object>(filters?: TFilters) =>
      ['activity', 'list', filters ?? {}] as const,
    recent: (limit: number) => ['activity', 'recent', limit] as const,
  },
  audit: {
    all: () => ['audit'] as const,
    list: <TFilters extends object>(filters?: TFilters) =>
      ['audit', 'list', filters ?? {}] as const,
    auditableAdmins: () => ['audit', 'auditable-admins'] as const,
  },
  // Keyed by the two ISO range bounds so every date-range preset (or a
  // custom range) gets its own cache entry -- switching ranges and back is a
  // cache hit, not a refetch.
  analytics: {
    all: () => ['analytics'] as const,
    kpiSummary: (dateFrom: string, dateTo: string) =>
      ['analytics', 'kpi-summary', dateFrom, dateTo] as const,
    users: (dateFrom: string, dateTo: string) => ['analytics', 'users', dateFrom, dateTo] as const,
    dealers: (dateFrom: string, dateTo: string) =>
      ['analytics', 'dealers', dateFrom, dateTo] as const,
    showrooms: (dateFrom: string, dateTo: string) =>
      ['analytics', 'showrooms', dateFrom, dateTo] as const,
    vehicles: (dateFrom: string, dateTo: string) =>
      ['analytics', 'vehicles', dateFrom, dateTo] as const,
    appointments: (dateFrom: string, dateTo: string) =>
      ['analytics', 'appointments', dateFrom, dateTo] as const,
    carRequests: (dateFrom: string, dateTo: string) =>
      ['analytics', 'car-requests', dateFrom, dateTo] as const,
    reports: (dateFrom: string, dateTo: string) =>
      ['analytics', 'reports', dateFrom, dateTo] as const,
    activity: (dateFrom: string, dateTo: string) =>
      ['analytics', 'activity', dateFrom, dateTo] as const,
  },
  // A single key: the whole ~70-row table is always fetched in full (no
  // filters/pagination/detail-view -- see settings.service.ts), so there is
  // exactly one cache entry to invalidate on every update/reset/Realtime event.
  settings: {
    all: () => ['settings'] as const,
  },
  billing: {
    plans: {
      all: () => ['billing', 'plans'] as const,
      list: <TFilters extends object>(filters?: TFilters) =>
        ['billing', 'plans', 'list', filters ?? {}] as const,
      detail: (planId: string) => ['billing', 'plans', 'detail', planId] as const,
    },
    subscriptions: {
      all: () => ['billing', 'subscriptions'] as const,
      list: <TFilters extends object>(filters?: TFilters) =>
        ['billing', 'subscriptions', 'list', filters ?? {}] as const,
      detail: (subId: string) => ['billing', 'subscriptions', 'detail', subId] as const,
      payments: (subId: string) => ['billing', 'subscriptions', subId, 'payments'] as const,
    },
    payments: {
      all: () => ['billing', 'payments'] as const,
      list: <TFilters extends object>(filters?: TFilters) =>
        ['billing', 'payments', 'list', filters ?? {}] as const,
      detail: (paymentId: string) => ['billing', 'payments', 'detail', paymentId] as const,
    },
    invoices: {
      all: () => ['billing', 'invoices'] as const,
      list: <TFilters extends object>(filters?: TFilters) =>
        ['billing', 'invoices', 'list', filters ?? {}] as const,
    },
  },
  carRequests: {
    all: () => ['carRequests'] as const,
    list: <TFilters extends object>(filters?: TFilters) =>
      ['carRequests', 'list', filters ?? {}] as const,
    detail: (requestId: string) => ['carRequests', 'detail', requestId] as const,
  },
  showrooms: {
    all: () => ['showrooms'] as const,
    list: <TFilters extends object>(filters?: TFilters) =>
      ['showrooms', 'list', filters ?? {}] as const,
    detail: (showroomId: string) => ['showrooms', 'detail', showroomId] as const,
  },
  heroCarousel: {
    all: () => ['heroCarousel'] as const,
    list: <TFilters extends object>(filters?: TFilters) =>
      ['heroCarousel', 'list', filters ?? {}] as const,
    detail: (slideId: string) => ['heroCarousel', 'detail', slideId] as const,
    stats: () => ['heroCarousel', 'stats'] as const,
    targetEntities: (action: string, query?: string) =>
      ['heroCarousel', 'targetEntities', action, query ?? ''] as const,
  },
  brands: {
    all: () => ['brands'] as const,
    list: () => ['brands', 'list'] as const,
  },
  search: {
    results: (query: string) => ['search', 'results', query] as const,
  },
} as const;

