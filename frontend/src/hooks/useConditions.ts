import { useQuery } from '@tanstack/react-query';
import { fetchConditionsReports, fetchConditionsSummary } from '../api/conditions';
import type { FilterState } from '../api/types';

export function useConditionsSummary(filters: FilterState) {
  return useQuery({
    queryKey: [
      'conditions-summary',
      filters.route,
      filters.location,
      filters.year,
      filters.month,
      filters.season,
      filters.disruptionType,
    ],
    queryFn: ({ signal }) => fetchConditionsSummary(filters, signal),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

export function useConditionsReports(
  filters: FilterState,
  options: { page?: number; pageSize?: number; sort?: string } = {},
) {
  return useQuery({
    queryKey: [
      'conditions-reports',
      filters.route,
      filters.location,
      filters.year,
      filters.month,
      filters.season,
      filters.disruptionType,
      options.page ?? 1,
      options.pageSize ?? 15,
      options.sort ?? 'date_desc',
    ],
    queryFn: ({ signal }) => fetchConditionsReports(filters, options, signal),
    staleTime: 2 * 60 * 1000,
    retry: 1,
  });
}
