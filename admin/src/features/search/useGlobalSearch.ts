import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { queryKeys } from '@/lib/queryKeys';
import { globalSearch } from '@/services/search.service';

export function useGlobalSearch(term: string) {
  const debounced = useDebouncedValue(term, 300);
  const trimmed = debounced.trim();

  return useQuery({
    queryKey: queryKeys.search.query(trimmed),
    queryFn: () => globalSearch(trimmed),
    enabled: trimmed.length >= 2,
    placeholderData: keepPreviousData,
  });
}
