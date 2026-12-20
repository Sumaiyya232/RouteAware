import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  fetchLocations,
  fetchRouteCompare,
  fetchRouteDetail,
  fetchRoutes,
} from '../api/routes';

export function useRoutes(params: { search?: string; origin?: string; destination?: string } = {}) {
  return useQuery({
    queryKey: ['routes', params.search ?? '', params.origin ?? '', params.destination ?? ''],
    queryFn: ({ signal }) => fetchRoutes(params, signal),
    // Keep showing the previous list while a new search/filter loads (no skeleton flash).
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

export function useRouteDetail(routeId: string | undefined) {
  return useQuery({
    queryKey: ['route-detail', routeId ?? ''],
    queryFn: ({ signal }) => fetchRouteDetail(routeId!, signal),
    enabled: Boolean(routeId),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

export function useRouteCompare(ids: string[]) {
  const key = [...ids].sort().join(',');
  return useQuery({
    queryKey: ['route-compare', key],
    queryFn: ({ signal }) => fetchRouteCompare(ids, signal),
    enabled: ids.length >= 2 && ids.length <= 4,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

export function useLocations(route?: string) {
  return useQuery({
    queryKey: ['locations', route ?? ''],
    queryFn: ({ signal }) => fetchLocations(route, signal),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}
