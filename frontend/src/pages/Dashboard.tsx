import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Clock, Compass, Route as RouteIcon } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { FilterBar } from '../components/ui/FilterBar';
import { KpiCard } from '../components/ui/KpiCard';
import { WeatherIcon } from '../components/ui/WeatherIcon';
import { SyntheticBadge } from '../components/ui/SyntheticBadge';
import { ChartSkeleton, EmptyState, ErrorState, KpiSkeleton } from '../components/ui/States';
import { ChartCard } from '../components/charts/ChartCard';
import {
  AXIS_TICK_STYLE,
  BAR_RADIUS_RIGHT,
  BAR_RADIUS_TOP,
  CHART_COLORS,
  GRID_STYLE,
  TOOLTIP_STYLE,
} from '../components/charts/chartTheme';
import { RouteMap } from '../components/routes/RouteMap';
import { useFilterOptions, useUrlFilters } from '../hooks/useFilters';
import { useKpis } from '../hooks/useKpis';
import { useLocations, useRoutes } from '../hooks/useRoutes';
import { useWeatherSeasonal, useWeatherTrends } from '../hooks/useWeather';
import { useConditionsSummary } from '../hooks/useConditions';
import { SEASON_DEFINITION } from '../utils/constants';
import {
  formatCm,
  formatDurationHours,
  formatKm,
  formatMm,
  formatMonthYear,
  formatNumber,
  formatPeriodRange,
  formatTempC,
} from '../utils/format';

export default function Dashboard() {
  const { filters, setFilter, clearFilters, activeCount } = useUrlFilters();
  const filterOptionsQuery = useFilterOptions();
  const kpisQuery = useKpis(filters);
  const routesQuery = useRoutes({});
  const locationsQuery = useLocations(filters.route);
  const weatherTrendsQuery = useWeatherTrends(filters, { granularity: 'month' });
  const weatherSeasonalQuery = useWeatherSeasonal(filters);
  const conditionsQuery = useConditionsSummary(filters);

  const [routeMetric, setRouteMetric] = useState<'distance' | 'duration'>('distance');
  const [seasonMetric, setSeasonMetric] = useState<'avg_temp_c' | 'total_precipitation_mm' | 'total_snowfall_cm' | 'avg_wind_max_kmh'>('avg_temp_c');
  const [conditionView, setConditionView] = useState<'month' | 'location'>('month');

  const kpis = kpisQuery.data?.data;
  const routes = routesQuery.data?.data ?? [];
  const locations = locationsQuery.data?.data ?? [];
  const weatherTrends = (weatherTrendsQuery.data?.data ?? []).map((pt) => ({
    ...pt,
    label: pt.month ? formatMonthYear(pt.year, pt.month) : String(pt.year),
  }));
  const weatherSeasonal = weatherSeasonalQuery.data?.data ?? [];
  const conditions = conditionsQuery.data?.data;

  const periodLabel = formatPeriodRange(kpis?.weather.period_from, kpis?.weather.period_to);
  const filterSummary = Object.entries(filters)
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');

  const seasonMeta = {
    avg_temp_c: { label: 'Avg Temp (°C)', unit: ' °C', color: CHART_COLORS.blush, fmt: (v: number) => formatTempC(v) },
    total_precipitation_mm: { label: 'Total Precip (mm)', unit: ' mm', color: CHART_COLORS.sky, fmt: (v: number) => formatMm(v) },
    total_snowfall_cm: { label: 'Total Snowfall (cm)', unit: ' cm', color: CHART_COLORS.lavender, fmt: (v: number) => formatCm(v) },
    avg_wind_max_kmh: { label: 'Avg Max Wind (km/h)', unit: ' km/h', color: CHART_COLORS.sage, fmt: (v: number) => `${formatNumber(v, 1)} km/h` },
  }[seasonMetric];

  return (
    <PageShell
      greeting="welcome back to the north"
      title="Analytics Dashboard"
      subtitle="Interactive overview of routes, historical weather patterns, and recorded disruption scenarios."
      topBarContent={
        <FilterBar
          options={filterOptionsQuery.data?.data}
          filters={filters}
          onChange={setFilter}
          onClear={clearFilters}
          activeCount={activeCount}
          disabled={filterOptionsQuery.isError}
        />
      }
    >
      {/* FR-2.2 KPI Cards */}
      {kpisQuery.isLoading ? (
        <KpiSkeleton count={6} />
      ) : kpisQuery.isError ? (
        <ErrorState error={kpisQuery.error} onRetry={() => kpisQuery.refetch()} />
      ) : kpis ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" aria-label="Headline KPIs">
          <KpiCard
            label="Total Routes"
            value={formatNumber(kpis.routes.total_routes)}
            icon={<Compass className="w-5 h-5" strokeWidth={1.75} />}
            tone="sage"
            sourceNote="From DimRoute (OpenRouteService)"
          />
          <KpiCard
            label="Average Route Distance"
            value={formatNumber(kpis.routes.avg_distance_km, 1)}
            unit="km"
            icon={<RouteIcon className="w-5 h-5" strokeWidth={1.75} />}
            tone="sky"
            sourceNote={`Longest: ${formatKm(kpis.routes.longest_route_km)}`}
          />
          <KpiCard
            label="Average Estimated Duration"
            value={formatNumber(kpis.routes.avg_estimated_duration_hours, 2)}
            unit="hours"
            icon={<Clock className="w-5 h-5" strokeWidth={1.75} />}
            tone="lavender"
            sourceNote={`Approx. ${formatDurationHours(kpis.routes.avg_estimated_duration_hours)} · estimate only`}
          />
          <KpiCard
            label="Average Temperature"
            value={formatNumber(kpis.weather.avg_temp_c, 1)}
            unit="°C"
            icon={<WeatherIcon kind="temp" />}
            tone="blush"
            sourceNote={`From ${formatNumber(kpis.weather.total_weather_observations)} daily records`}
          />
          <KpiCard
            label="Total Precipitation"
            value={formatNumber(kpis.weather.total_precipitation_mm, 1)}
            unit="mm"
            icon={<WeatherIcon kind="rain" />}
            tone="sky"
            sourceNote={`Avg ${formatMm(kpis.weather.avg_precipitation_mm)} per day · Snowfall: ${formatCm(kpis.weather.total_snowfall_cm)} (${formatNumber(kpis.weather.snowfall_days)} days)`}
          />
          <KpiCard
            label="Road-Condition Reports"
            value={formatNumber(kpis.disruptions.total_disruption_reports)}
            unit="events"
            icon={<WeatherIcon kind="barrier" />}
            tone="danger"
            badge={<SyntheticBadge isSynthetic={kpis.disruptions.synthetic_reports > 0} />}
            sourceNote={`${kpis.disruptions.verified_reports} verified · ${kpis.disruptions.synthetic_reports} synthetic`}
          />
        </section>
      ) : null}

      {/* FR-2.3 Route Comparison & FR-2.7 Map Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {routesQuery.isLoading ? (
          <ChartSkeleton />
        ) : routesQuery.isError ? (
          <ErrorState error={routesQuery.error} onRetry={() => routesQuery.refetch()} compact />
        ) : (
          <ChartCard
            title={
              routeMetric === 'distance'
                ? 'Route Distance Comparison'
                : 'Estimated Duration by Route'
            }
            subtitle="Comparison of all six KKH / Hunza corridors (driving-car profile). Click a bar to filter."
            recordCount={routes.length}
            dataNote="Source: DimRoute (OpenRouteService driving-car snapshot)"
            headerRight={
              <div className="inline-flex rounded-full border border-line bg-ivory p-0.5 text-[12px] font-semibold">
                <button
                  type="button"
                  onClick={() => setRouteMetric('distance')}
                  className={`px-3 py-1 rounded-full cursor-pointer transition-colors ${
                    routeMetric === 'distance' ? 'bg-sage text-forest' : 'text-forest-muted'
                  }`}
                >
                  Distance (km)
                </button>
                <button
                  type="button"
                  onClick={() => setRouteMetric('duration')}
                  className={`px-3 py-1 rounded-full cursor-pointer transition-colors ${
                    routeMetric === 'duration' ? 'bg-sky text-forest' : 'text-forest-muted'
                  }`}
                >
                  Est. duration (h)
                </button>
              </div>
            }
            tableView={
              <div className="overflow-x-auto">
                <table className="w-full text-[13px] text-left">
                  <thead>
                    <tr className="border-b border-line text-forest-muted">
                      <th className="py-2 pr-3">Route</th>
                      <th className="py-2 px-3">Distance (km)</th>
                      <th className="py-2 pl-3">Estimated duration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60 tabular-nums">
                    {routes.map((r) => (
                      <tr key={r.route_id}>
                        <td className="py-2 pr-3 font-semibold text-forest">{r.route_name}</td>
                        <td className="py-2 px-3">{formatKm(r.distance_km)}</td>
                        <td className="py-2 pl-3">{formatDurationHours(r.estimated_duration_hours)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            }
          >
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={routes}
                  layout="vertical"
                  margin={{ top: 4, right: 20, bottom: 4, left: 10 }}
                >
                  <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="4 4" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={AXIS_TICK_STYLE}
                    unit={routeMetric === 'distance' ? ' km' : ' h'}
                  />
                  <YAxis
                    type="category"
                    dataKey="route_name"
                    width={150}
                    tick={AXIS_TICK_STYLE}
                  />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(val: number) =>
                      routeMetric === 'distance'
                        ? [formatKm(val), 'Distance']
                        : [formatDurationHours(val), 'Estimated duration']
                    }
                  />
                  <Bar
                    dataKey={routeMetric === 'distance' ? 'distance_km' : 'estimated_duration_hours'}
                    fill={routeMetric === 'distance' ? CHART_COLORS.sage : CHART_COLORS.sky}
                    radius={BAR_RADIUS_RIGHT}
                    cursor="pointer"
                    onClick={(e) => {
                      const id = (e as { payload?: { route_id?: string } } | undefined)?.payload?.route_id;
                      if (id) setFilter('route', filters.route === id ? undefined : id);
                    }}
                  >
                    {routes.map((r) => (
                      <Cell
                        key={r.route_id}
                        fillOpacity={!filters.route || filters.route === r.route_id ? 1 : 0.35}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        )}

        {/* FR-2.7 Map Preview Card */}
        <section className="journal-card bg-card p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-heading text-[18px] font-semibold text-forest">
                Corridor Map Preview
              </h3>
              <p className="text-[13px] text-forest-muted mt-0.5">
                Click a corridor to filter the whole dashboard to it; click again to clear.
              </p>
            </div>
            <Link
              to="/routes"
              className="inline-flex items-center gap-1 rounded-full bg-sage-100 border border-sage px-3 py-1.5 text-[12px] font-semibold text-forest hover:bg-sage shrink-0"
            >
              Route Explorer
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </div>
          {locationsQuery.isLoading ? (
            <div className="skeleton-shimmer h-[288px]" />
          ) : locationsQuery.isError ? (
            <ErrorState error={locationsQuery.error} onRetry={() => locationsQuery.refetch()} compact />
          ) : (
            <RouteMap
              locations={locations}
              routes={routes}
              highlightRouteId={filters.route}
              onRouteSelect={(id) => setFilter('route', filters.route === id ? undefined : id)}
              heightClass="h-[288px]"
            />
          )}
        </section>
      </div>

      {/* FR-2.4 Weather Trend (two aligned charts for clear single-axis readability) */}
      {weatherTrendsQuery.isLoading ? (
        <ChartSkeleton />
      ) : weatherTrendsQuery.isError ? (
        <ErrorState error={weatherTrendsQuery.error} onRetry={() => weatherTrendsQuery.refetch()} compact />
      ) : weatherTrends.length === 0 ? (
        <EmptyState activeFilterSummary={filterSummary} onClearFilters={clearFilters} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard
            title="Monthly Average Temperature"
            subtitle="Mean daily midpoint temperature (°C) across selected stations."
            periodLabel={periodLabel}
            recordCount={weatherTrendsQuery.data?.meta.count}
            dataNote="Source: FactWeatherDaily (Open-Meteo Historical Archive)"
            legends={[{ label: 'Avg Temperature (°C)', color: CHART_COLORS.blush }]}
          >
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weatherTrends} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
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
                    dot={{ r: 2.5 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <ChartCard
            title="Monthly Total Precipitation"
            subtitle="Cumulative monthly rainfall & water-equivalent precipitation (mm)."
            periodLabel={periodLabel}
            recordCount={weatherTrendsQuery.data?.meta.count}
            dataNote="Source: FactWeatherDaily (Open-Meteo Historical Archive)"
            legends={[{ label: 'Total Precipitation (mm)', color: CHART_COLORS.sky }]}
          >
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weatherTrends} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                  <CartesianGrid {...GRID_STYLE} />
                  <XAxis dataKey="label" tick={AXIS_TICK_STYLE} minTickGap={24} />
                  <YAxis tick={AXIS_TICK_STYLE} unit=" mm" width={62} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(val: number) => [formatMm(val), 'Total Precipitation']}
                  />
                  <Bar
                    dataKey="total_precipitation_mm"
                    fill={CHART_COLORS.sky}
                    radius={BAR_RADIUS_TOP}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      )}

      {/* FR-2.5 Seasonal Analysis & FR-2.6 Accessibility Reports Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {weatherSeasonalQuery.isLoading ? (
          <ChartSkeleton />
        ) : weatherSeasonalQuery.isError ? (
          <ErrorState error={weatherSeasonalQuery.error} onRetry={() => weatherSeasonalQuery.refetch()} compact />
        ) : (
          <ChartCard
            title="Seasonal Weather Patterns"
            subtitle={SEASON_DEFINITION}
            periodLabel={periodLabel}
            recordCount={weatherSeasonal.reduce((acc, s) => acc + s.record_count, 0)}
            dataNote="Source: FactWeatherDaily joined with DimDate.season"
            headerRight={
              <select
                aria-label="Seasonal weather metric"
                className="rounded-full border border-line bg-ivory px-3 py-1.5 text-[12px] font-semibold text-forest cursor-pointer"
                value={seasonMetric}
                onChange={(e) => setSeasonMetric(e.target.value as typeof seasonMetric)}
              >
                <option value="avg_temp_c">Temperature (°C)</option>
                <option value="total_precipitation_mm">Precipitation (mm)</option>
                <option value="total_snowfall_cm">Snowfall (cm)</option>
                <option value="avg_wind_max_kmh">Wind speed (km/h)</option>
              </select>
            }
          >
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weatherSeasonal} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                  <CartesianGrid {...GRID_STYLE} />
                  <XAxis dataKey="season" tick={AXIS_TICK_STYLE} />
                  <YAxis tick={AXIS_TICK_STYLE} unit={seasonMeta.unit} width={66} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(val: number) => [seasonMeta.fmt(val), seasonMeta.label]}
                  />
                  <Bar dataKey={seasonMetric} fill={seasonMeta.color} radius={BAR_RADIUS_TOP} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        )}

        {conditionsQuery.isLoading ? (
          <ChartSkeleton />
        ) : conditionsQuery.isError ? (
          <ErrorState error={conditionsQuery.error} onRetry={() => conditionsQuery.refetch()} compact />
        ) : conditions ? (
          <ChartCard
            title="Road-Condition Reports Summary"
            subtitle="Recorded separately from weather observations — never derived from weather."
            badge={<SyntheticBadge isSynthetic={conditions.totals.synthetic_reports > 0} />}
            recordCount={conditions.totals.total_reports}
            periodLabel={periodLabel}
            dataNote="Source: FactDisruption (is_synthetic = 1 test data)"
            headerRight={
              <div className="inline-flex rounded-full border border-line bg-ivory p-0.5 text-[12px] font-semibold">
                <button
                  type="button"
                  onClick={() => setConditionView('month')}
                  className={`px-3 py-1 rounded-full cursor-pointer ${
                    conditionView === 'month' ? 'bg-danger-soft text-forest' : 'text-forest-muted'
                  }`}
                >
                  By month
                </button>
                <button
                  type="button"
                  onClick={() => setConditionView('location')}
                  className={`px-3 py-1 rounded-full cursor-pointer ${
                    conditionView === 'location' ? 'bg-danger-soft text-forest' : 'text-forest-muted'
                  }`}
                >
                  By location
                </button>
              </div>
            }
          >
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={
                    conditionView === 'month' ? conditions.by_month : conditions.by_location
                  }
                  margin={{ top: 8, right: 12, bottom: 20, left: 0 }}
                >
                  <CartesianGrid {...GRID_STYLE} />
                  <XAxis
                    dataKey={conditionView === 'month' ? 'month_name' : 'location_name'}
                    tick={AXIS_TICK_STYLE}
                    interval={0}
                    angle={conditionView === 'month' ? -30 : -20}
                    textAnchor="end"
                    height={52}
                  />
                  <YAxis tick={AXIS_TICK_STYLE} allowDecimals={false} width={44} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(val: number) => [`${val} events`, 'Synthetic reports']}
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
        ) : null}
      </div>
    </PageShell>
  );
}
