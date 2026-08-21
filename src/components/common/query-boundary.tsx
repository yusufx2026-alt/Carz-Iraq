import type { UseQueryResult } from '@tanstack/react-query';

import { EmptyState } from '@/components/ui/empty-state';

import { ErrorState } from './error-state';
import { LoadingState } from './loading-state';

export interface QueryBoundaryProps<T> {
  // The full UseQueryResult (not a Pick of it) so isPending/isError narrow
  // `data` through TanStack Query's own discriminated union -- a Pick loses
  // the correlation between those flags and flattens `data` to `T | undefined`.
  query: UseQueryResult<T>;
  children: (data: T) => React.ReactNode;
  loadingMessage?: string;
  /** A skeleton layout to show instead of the default spinner while pending -- e.g. Home's per-section skeletons (Prompt 31 §19), so a slow section never shows a blank screen. */
  loadingSkeleton?: React.ReactNode;
  isEmpty?: (data: T) => boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}

/**
 * The loading/error/empty/success wiring every data-driven screen needs,
 * written once. `query` is any TanStack Query result; `children` only ever
 * runs once data has actually loaded successfully and passed the isEmpty
 * check, so it can assume non-empty, defined data.
 */
export function QueryBoundary<T>({
  query,
  children,
  loadingMessage,
  loadingSkeleton,
  isEmpty,
  emptyTitle = 'Nothing here yet',
  emptyDescription,
}: QueryBoundaryProps<T>) {
  if (query.isPending) return loadingSkeleton ?? <LoadingState message={loadingMessage} />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (isEmpty?.(query.data))
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  return <>{children(query.data)}</>;
}
