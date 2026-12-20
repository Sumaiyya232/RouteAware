import { apiGet } from './client';
import type { ApiEnvelope, FiltersData } from './types';

export function fetchFilters(signal?: AbortSignal): Promise<ApiEnvelope<FiltersData>> {
  return apiGet<FiltersData>('/api/filters', undefined, signal);
}
