import { useSearchEntitiesQuery } from '@/api/intavia.service';
import { useSearchParams } from '@/app/route/use-search-params';
import { useSearchEntitiesFilters } from '@/components/search/use-search-entities-filters';

export function useSearchEntitiesResults() {
  const { isSearchParamsReady } = useSearchParams();
  const searchEntitiesFilters = useSearchEntitiesFilters();
  /** Avoid sending a slow request without filters before search params are available. */
  const query = useSearchEntitiesQuery(searchEntitiesFilters, { skip: !isSearchParamsReady });

  return query;
}
