import { Link, useParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeft, Clock, MapPin, Route as RouteIcon } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { KpiCard } from '../components/ui/KpiCard';
import { WeatherIcon } from '../components/ui/WeatherIcon';
import { SyntheticBadge } from '../components/ui/SyntheticBadge';
import { ChartCard } from '../components/charts/ChartCard';
import {
  AXIS_TICK_STYLE,
  BAR_RADIUS_TOP,
  CHART_COLORS,
  GRID_STYLE,
  TOOLTIP_STYLE,
} from '../components/charts/chartTheme';
import { RouteMap } from '../components/routes/RouteMap';
import { ErrorState, KpiSkeleton, Skeleton } from '../components/ui/States';
import { getRouteImage } from '../assets/images';
import { useLocations, useRouteDetail } from '../hooks/useRoutes';
import { useWeatherTrends } from '../hooks/useWeather';
import {
  formatCm,
  formatDurationHours,
  formatMm,
  formatMonthYear,
  formatNumber,
  formatTempC,
  formatWindKmh,
} from '../utils/format';

export default function RouteDetail() {
  const { id } = useParams<{ id: string }>();
  const detailQuery = useRouteDetail(id);
  const locationsQuery = useLocations(id);
  const weatherQuery = useWeatherTrends({ route: id }, { granularity: 'month' });

  const detail = detailQuery.data?.data;
  const route = detail?.route;
  const image = getRouteImage(id ?? '');
  const trendData = (weatherQuery.data?.data ?? []).map((pt) => ({
    ...pt,
    label: pt.month ? formatMonthYear(pt.year, pt.month) : String(pt.year),
  }));

  return (
    <PageShell
      greeting="corridor dossier"
      title={route ? route.route_name : `Route ${id ?? ''}`}
      subtitle={
        route
          ? `${route.origin_name} to ${route.destination_name} · ${route.routing_profile} profile`
          : 'Detailed historical view of route distance, endpoint weather, and labelled disruption events.'
      }
      topBarContent={
        <Link
          to="/routes"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-forest-muted hover:text-forest"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          Back to Route Explorer
        </Link>
      }
    >
      {detailQuery.isLoading ? (
        <div className="space-y-6">
          <Skeleton className="h-64 w-full" />
          <KpiSkeleton count={4} />
        </div>
      ) : detailQuery.isError ? (
        <ErrorState error={detailQuery.error} onRetry={() => detailQuery.refetch()} />
      ) : detail && route ? (
        <>
          {/* Hero photo banner (crisp, static, zero flicker) */}
          <div className="relative journal-card overflow-hidden h-56 sm:h-72">
            <img
              src={image.src}
              alt={image.alt}
              className="w-full h-full object-cover block"
              style={{ objectPosition: image.objectPosition }}
            />
            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-3">
              <div className="rounded-[16px] bg-card/95 border border-line px-4 py-2.5">
                <span className="inline-block rounded-full bg-sage-100 border border-sage px-2.5 py-0.5 text-[12px] font-semibold text-forest mb-1 tabular-nums">
                  {route.route_id}
                </span>
                <h2 className="font-heading text-[24px] sm:text-[30px] font-bold text-forest leading-tight">
                  {route.route_name}
                </h2>
              </div>
              <div className="flex items-center gap-2 text-[13px] font-semibold text-forest bg-card border border-line rounded-full px-3.5 py-1.5">
                <MapPin className="w-4 h-4 text-sage-600" aria-hidden="true" />
                {route.origin_name} → {route.destination_name}
              </div>
            </div>
          </div>

          {/* Key facts strip */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Distance"
              value={formatNumber(route.distance_km, 2)}
              unit="km"
              icon={<RouteIcon className="w-5 h-5" strokeWidth={1.75} />}
              tone="sage"
              sourceNote="From DimRoute"
            />
            <KpiCard
              label="Estimated Duration"
              value={formatNumber(route.estimated_duration_hours, 2)}
              unit="hours"
              icon={<Clock className="w-5 h-5" strokeWidth={1.75} />}
              tone="sky"
              sourceNote={`Approx. ${formatDurationHours(route.estimated_duration_hours)} · estimate only`}
            />
            <KpiCard
              label="Routing Profile"
              value={route.routing_profile}
              icon={<MapPin className="w-5 h-5" strokeWidth={1.75} />}
              tone="lavender"
              sourceNote="OpenRouteService snapshot"
            />
            <KpiCard
              label="Disruption Events"
              value={formatNumber(detail.disruption_summary.total_reports)}
              unit="events"
              icon={<WeatherIcon kind="barrier" />}
              tone="danger"
              badge={<SyntheticBadge isSynthetic={detail.disruption_summary.synthetic_reports > 0} />}
              sourceNote={`${detail.disruption_summary.verified_reports} verified · ${detail.disruption_summary.synthetic_reports} synthetic`}
            />
          </section>

          {/* Route Map + Endpoint Weather Table */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="journal-card bg-card p-5 sm:p-6 space-y-3">
              <h3 className="font-heading text-[18px] font-semibold text-forest">
                Corridor Map
              </h3>
              {locationsQuery.isLoading ? (
                <Skeleton className="h-[300px]" />
              ) : (
                <RouteMap
                  locations={locationsQuery.data?.data ?? []}
                  routes={[route]}
                  highlightRouteId={route.route_id}
                  heightClass="h-[300px]"
                />
              )}
            </section>

            <section className="journal-card bg-card p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="font-heading text-[18px] font-semibold text-forest">
                  Endpoint Weather Summary
                </h3>
                <p className="text-[13px] text-forest-muted">
                  Historical averages for {route.origin_name} and {route.destination_name} (FactWeatherDaily).
                </p>
              </div>
              <div className="space-y-3">
                {detail.weather_summary.map((w) => (
                  <div
                    key={w.location_id}
                    className="rounded-[16px] bg-ivory border border-line p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-heading font-semibold text-[16px] text-forest">
                        {w.location_name}
                      </span>
                      <span className="text-[12px] text-forest-muted tabular-nums">
                        {w.record_count.toLocaleString()} daily records
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[13px] tabular-nums">
                      <div>
                        <p className="text-[12px] text-forest-muted">Avg Temp</p>
                        <p className="font-semibold text-forest">{formatTempC(w.avg_temp_c)}</p>
                      </div>
                      <div>
                        <p className="text-[12px] text-forest-muted">Precipitation</p>
                        <p className="font-semibold text-forest">{formatMm(w.total_precipitation_mm)}</p>
                      </div>
                      <div>
                        <p className="text-[12px] text-forest-muted">Snowfall</p>
                        <p className="font-semibold text-forest">{formatCm(w.total_snowfall_cm)}</p>
                      </div>
                      <div>
                        <p className="text-[12px] text-forest-muted">Avg Max Wind</p>
                        <p className="font-semibold text-forest">{formatWindKmh(w.avg_wind_max_kmh)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Route-filtered Weather Trend + Disruption Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard
              title="Endpoint Monthly Temperature Trend"
              subtitle={`Combined monthly midpoint temperature across ${route.origin_name} & ${route.destination_name}.`}
              recordCount={weatherQuery.data?.meta.count}
              dataNote="Source: FactWeatherDaily (Open-Meteo)"
              legends={[{ label: 'Avg Temperature (°C)', color: CHART_COLORS.blush }]}
            >
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                    <CartesianGrid {...GRID_STYLE} />
                    <XAxis dataKey="label" tick={AXIS_TICK_STYLE} minTickGap={24} />
                    <YAxis tick={AXIS_TICK_STYLE} unit=" °C" width={54} />
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      formatter={(val: number) => [formatTempC(val), 'Avg Temperature']}
                    />
                    <Line
                      type="monotone"
                      dataKey="avg_temp_c"
                      stroke={CHART_COLORS.blush}
                      strokeWidth={2}
                      dot={{ r: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Disruption Events by Category"
              subtitle="Recorded separately from weather observations."
              badge={<SyntheticBadge isSynthetic={detail.disruption_summary.synthetic_reports > 0} />}
              recordCount={detail.disruption_summary.total_reports}
              dataNote="Source: FactDisruption (is_synthetic = 1 simulated data)"
            >
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={detail.disruption_summary.by_type}
                    margin={{ top: 8, right: 12, bottom: 28, left: 0 }}
                  >
                    <CartesianGrid {...GRID_STYLE} />
                    <XAxis
                      dataKey="disruption_type"
                      tick={AXIS_TICK_STYLE}
                      interval={0}
                      angle={-22}
                      textAnchor="end"
                      height={58}
                    />
                    <YAxis tick={AXIS_TICK_STYLE} allowDecimals={false} width={44} />
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      formatter={(val: number) => [`${val} events`, 'Synthetic events']}
                    />
                    <Bar
                      dataKey="report_count"
                      fill={CHART_COLORS.closure}
                      radius={BAR_RADIUS_TOP}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>
        </>
      ) : null}
    </PageShell>
  );
}
