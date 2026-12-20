import { apiGet } from './client';
import type {
  ApiEnvelope,
  ConditionsSummaryData,
  DisruptionReportItem,
  FilterState,
} from './types';

export function fetchConditionsSummary(
  filters: FilterState,
  signal?: AbortSignal,
): Promise<ApiEnvelope<ConditionsSummaryData>> {
  return apiGet<ConditionsSummaryData>(
    '/api/conditions/summary',
    {
      route: filters.route,
      location: filters.location,
      year: filters.year,
      month: filters.month,
      season: filters.season,
      disruptionType: filters.disruptionType,
    },
    signal,
  );
}

export function fetchConditionsReports(
  filters: FilterState,
  options: { page?: number; pageSize?: number; sort?: string } = {},
  signal?: AbortSignal,
): Promise<ApiEnvelope<DisruptionReportItem[]>> {
  return apiGet<DisruptionReportItem[]>(
    '/api/conditions/reports',
    {
      route: filters.route,
      location: filters.location,
      year: filters.year,
      month: filters.month,
      season: filters.season,
      disruptionType: filters.disruptionType,
      page: options.page ?? 1,
      pageSize: options.pageSize ?? 15,
      sort: options.sort ?? 'date_desc',
    },
    signal,
  );
}
