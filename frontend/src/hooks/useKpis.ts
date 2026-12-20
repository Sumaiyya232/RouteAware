import { useQuery } from '@tanstack/react-query';
import { fetchKpis } from '../api/kpis';
import type { FilterState } from '../api/types';

export function useKpis(filters: FilterState = {}) {
  return useQuery({
    queryKey: ['kpis', filters.route, filters.location, filters.year, filters.month, filters.season],
    queryFn: ({ signal }) => fetchKpis(filters, signal),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}
