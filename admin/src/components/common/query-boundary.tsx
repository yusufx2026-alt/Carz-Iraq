import type { UseQueryResult } from '@tanstack/react-query';

import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { LoadingState } from '@/components/ui/loading-state';

export interface QueryBoundaryProps<T> {
  // The full UseQueryResult (not a Pick of it) so isPending/isError narrow
  // `data` through TanStack Query's own discriminated union.
  query: UseQueryResult<T>;
  children: (data: T) => React.ReactNode;
  loadingMessage?: string;
  isEmpty?: (data: T) => boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}

/** Same loading/error/empty/success wiring as the mobile app's QueryBoundary -- see that file for the full rationale. */
export function QueryBoundary<T>({
  query,
  children,
  loadingMessage,
  isEmpty,
  emptyTitle = 'Nothing here yet',
  emptyDescription,
}: QueryBoundaryProps<T>) {
  if (query.isPending) return <LoadingState message={loadingMessage} />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (isEmpty?.(query.data))
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  return <>{children(query.data)}</>;
}
