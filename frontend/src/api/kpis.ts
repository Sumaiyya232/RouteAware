import { apiGet } from './client';
import type { ApiEnvelope, FilterState, KpisData } from './types';

export function fetchKpis(
  filters: FilterState,
  signal?: AbortSignal,
): Promise<ApiEnvelope<KpisData>> {
  return apiGet<KpisData>(
    '/api/kpis',
    {
      route: filters.route,
      location: filters.location,
      year: filters.year,
      month: filters.month,
      season: filters.season,
    },
    signal,
  );
}
