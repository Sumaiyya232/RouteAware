import { useQuery } from '@tanstack/react-query';
import { fetchWeatherSeasonal, fetchWeatherTrends } from '../api/weather';
import type { FilterState } from '../api/types';

export function useWeatherTrends(
  filters: FilterState,
  options: { granularity?: 'month' | 'year'; groupBy?: 'location' } = {},
) {
  return useQuery({
    queryKey: [
      'weather-trends',
      filters.route,
      filters.location,
      filters.year,
      filters.month,
      filters.season,
      options.granularity ?? 'month',
      options.groupBy ?? '',
    ],
    queryFn: ({ signal }) => fetchWeatherTrends(filters, options, signal),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

export function useWeatherSeasonal(
  filters: FilterState,
  options: { groupBy?: 'location' } = {},
) {
  return useQuery({
    queryKey: [
      'weather-seasonal',
      filters.route,
      filters.location,
      filters.year,
      options.groupBy ?? '',
    ],
    queryFn: ({ signal }) => fetchWeatherSeasonal(filters, options, signal),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}
