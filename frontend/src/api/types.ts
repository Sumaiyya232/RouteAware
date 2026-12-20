export interface ApiMeta {
  filters?: Record<string, string | number | null | undefined>;
  count?: number;
  page?: number;
  pageSize?: number;
  total?: number;
  totalPages?: number;
  period?: {
    from: string | null;
    to: string | null;
  };
  sourceNote?: string;
}

export interface ApiEnvelope<T> {
  data: T;
  meta: ApiMeta;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
  };
}

export interface FilterState {
  route?: string;
  location?: string;
  year?: string;
  month?: string;
  season?: string;
  disruptionType?: string;
}

export interface FilterOptionRoute {
  route_id: string;
  route_name: string;
  origin_name: string;
  destination_name: string;
}

export interface FilterOptionLocation {
  location_id: string;
  location_name: string;
  latitude: number;
  longitude: number;
}

export interface FilterOptionMonth {
  month: number;
  month_name: string;
}

export interface FilterOptionDisruptionType {
  disruption_type_id: number;
  disruption_type: string;
}

export interface FiltersData {
  routes: FilterOptionRoute[];
  locations: FilterOptionLocation[];
  years: number[];
  months: FilterOptionMonth[];
  seasons: string[];
  disruptionTypes: FilterOptionDisruptionType[];
}

export interface KpisData {
  routes: {
    total_routes: number;
    avg_distance_km: number | null;
    longest_route_km: number | null;
    avg_estimated_duration_hours: number | null;
  };
  weather: {
    total_weather_observations: number;
    avg_temp_max_c: number | null;
    avg_temp_min_c: number | null;
    avg_temp_c: number | null;
    total_precipitation_mm: number | null;
    avg_precipitation_mm: number | null;
    total_snowfall_cm: number | null;
    snowfall_days: number;
    avg_wind_max_kmh: number | null;
    peak_wind_max_kmh: number | null;
    period_from: string | null;
    period_to: string | null;
  };
  disruptions: {
    total_disruption_reports: number;
    synthetic_reports: number;
    verified_reports: number;
    locations_affected: number;
    avg_disruption_duration_hours: number | null;
  };
  years_of_weather_data: number;
}

export interface RouteItem {
  route_id: string;
  route_name: string;
  origin_name: string;
  destination_name: string;
  distance_km: number;
  estimated_duration_hours: number;
  routing_profile: string;
  origin_id: string | null;
  origin_lat: number | null;
  origin_lon: number | null;
  destination_id: string | null;
  destination_lat: number | null;
  destination_lon: number | null;
  encoded_polyline: string | null;
}

export interface RouteWeatherSummary {
  location_id: string;
  location_name: string;
  record_count: number;
  avg_temp_c: number | null;
  avg_temp_max_c: number | null;
  avg_temp_min_c: number | null;
  total_precipitation_mm: number | null;
  total_snowfall_cm: number | null;
  snowfall_days: number;
  avg_wind_max_kmh: number | null;
}

export interface RouteDisruptionSummary {
  total_reports: number;
  synthetic_reports: number;
  verified_reports: number;
  avg_duration_hours: number | null;
  by_type: Array<{ disruption_type: string; report_count: number }>;
}

export interface RouteDetailData {
  route: RouteItem;
  weather_summary: RouteWeatherSummary[];
  disruption_summary: RouteDisruptionSummary;
}

export interface RouteCompareItem extends RouteItem {
  avg_temp_c: number | null;
  total_precipitation_mm: number | null;
  total_snowfall_cm: number | null;
  avg_wind_max_kmh: number | null;
  total_disruption_reports: number;
  synthetic_disruption_reports: number;
}

export interface LocationItem {
  location_id: string;
  location_name: string;
  latitude: number;
  longitude: number;
  weather_days: number;
  disruption_reports: number;
}

export interface WeatherTrendPoint {
  year: number;
  month?: number;
  month_name?: string;
  location_id?: string;
  location_name?: string;
  record_count: number;
  avg_temp_c: number | null;
  avg_temp_max_c: number | null;
  avg_temp_min_c: number | null;
  total_precipitation_mm: number | null;
  avg_precipitation_mm: number | null;
  total_snowfall_cm: number | null;
  snowfall_days: number;
  avg_wind_max_kmh: number | null;
  peak_wind_max_kmh: number | null;
}

export interface WeatherSeasonalPoint {
  season: string;
  location_id?: string;
  location_name?: string;
  record_count: number;
  avg_temp_c: number | null;
  avg_temp_max_c: number | null;
  avg_temp_min_c: number | null;
  total_precipitation_mm: number | null;
  avg_precipitation_mm: number | null;
  total_snowfall_cm: number | null;
  snowfall_days: number;
  avg_wind_max_kmh: number | null;
}

export interface ConditionsSummaryData {
  totals: {
    total_reports: number;
    synthetic_reports: number;
    verified_reports: number;
    locations_affected: number;
    avg_duration_hours: number | null;
    most_affected_month: string | null;
    most_affected_month_count: number;
  };
  by_location: Array<{
    location_id: string;
    location_name: string;
    report_count: number;
    avg_duration_hours: number | null;
  }>;
  by_month: Array<{
    month: number;
    month_name: string;
    report_count: number;
  }>;
  by_season: Array<{
    season: string;
    report_count: number;
  }>;
  by_year: Array<{
    year: number;
    report_count: number;
  }>;
  by_type: Array<{
    disruption_type: string;
    report_count: number;
  }>;
  by_severity: Array<{
    severity: string;
    report_count: number;
  }>;
  by_road_status: Array<{
    road_status: string;
    report_count: number;
  }>;
}

export interface DisruptionReportItem {
  event_id: string;
  route_id: string;
  route_name: string;
  location_id: string;
  location_name: string;
  start_date: string;
  end_date: string | null;
  disruption_type: string;
  severity: string;
  road_status: string;
  duration_hours: number | null;
  description: string | null;
  is_synthetic: boolean;
  generation_method: string | null;
  source_name: string;
  source_type: string;
}

export interface MetaData {
  tables: Array<{ table_name: string; row_count: number; role: string }>;
  weather_period: { from: string | null; to: string | null; total_rows: number };
  disruptions_period: {
    from: string | null;
    to: string | null;
    total_rows: number;
    synthetic_rows: number;
    verified_rows: number;
  };
  sources: Array<{ source_id: number; source_name: string; source_type: string }>;
  season_definition: string;
  database_engine: string;
}
