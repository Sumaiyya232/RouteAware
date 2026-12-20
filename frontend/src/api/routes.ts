import { apiGet } from './client';
import type {
  ApiEnvelope,
  LocationItem,
  RouteCompareItem,
  RouteDetailData,
  RouteItem,
} from './types';

export function fetchRoutes(
  params: { search?: string; origin?: string; destination?: string } = {},
  signal?: AbortSignal,
): Promise<ApiEnvelope<RouteItem[]>> {
  return apiGet<RouteItem[]>('/api/routes', params, signal);
}

export function fetchRouteDetail(
  routeId: string,
  signal?: AbortSignal,
): Promise<ApiEnvelope<RouteDetailData>> {
  return apiGet<RouteDetailData>(`/api/routes/${encodeURIComponent(routeId)}`, undefined, signal);
}

export function fetchRouteCompare(
  ids: string[],
  signal?: AbortSignal,
): Promise<ApiEnvelope<RouteCompareItem[]>> {
  return apiGet<RouteCompareItem[]>('/api/routes/compare', { ids: ids.join(',') }, signal);
}

export function fetchLocations(
  route?: string,
  signal?: AbortSignal,
): Promise<ApiEnvelope<LocationItem[]>> {
  return apiGet<LocationItem[]>('/api/locations', { route }, signal);
}
