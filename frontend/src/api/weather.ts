import { apiGet } from './client';
import type {
  ApiEnvelope,
  FilterState,
  WeatherSeasonalPoint,
  WeatherTrendPoint,
} from './types';

export function fetchWeatherTrends(
  filters: FilterState,
  options: { granularity?: 'month' | 'year'; groupBy?: 'location' } = {},
  signal?: AbortSignal,
): Promise<ApiEnvelope<WeatherTrendPoint[]>> {
  return apiGet<WeatherTrendPoint[]>(
    '/api/weather/trends',
    {
      route: filters.route,
      location: filters.location,
      year: filters.year,
      month: filters.month,
      season: filters.season,
      granularity: options.granularity ?? 'month',
      groupBy: options.groupBy,
    },
    signal,
  );
}

export function fetchWeatherSeasonal(
  filters: FilterState,
  options: { groupBy?: 'location' } = {},
  signal?: AbortSignal,
): Promise<ApiEnvelope<WeatherSeasonalPoint[]>> {
  return apiGet<WeatherSeasonalPoint[]>(
    '/api/weather/seasonal',
    {
      route: filters.route,
      location: filters.location,
      year: filters.year,
      groupBy: options.groupBy,
    },
    signal,
  );
}
