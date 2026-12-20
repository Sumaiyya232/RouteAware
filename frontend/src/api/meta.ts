import { apiGet } from './client';
import type { ApiEnvelope, MetaData } from './types';

export function fetchMeta(signal?: AbortSignal): Promise<ApiEnvelope<MetaData>> {
  return apiGet<MetaData>('/api/meta', undefined, signal);
}
