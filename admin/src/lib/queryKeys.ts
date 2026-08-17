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
} as const;
