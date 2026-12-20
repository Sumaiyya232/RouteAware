import { useState } from 'react';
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
import { PageShell } from '../components/layout/PageShell';
import { FilterBar } from '../components/ui/FilterBar';
import { KpiCard } from '../components/ui/KpiCard';
import { WeatherIcon } from '../components/ui/WeatherIcon';
import { ChartCard } from '../components/charts/ChartCard';
import { HeatmapCard } from '../components/charts/HeatmapCard';
import {
  AXIS_TICK_STYLE,
  BAR_RADIUS_TOP,
  CHART_COLORS,
  CHART_SERIES_ORDER,
  GRID_STYLE,
  TOOLTIP_STYLE,
} from '../components/charts/chartTheme';
import { ChartSkeleton, EmptyState, ErrorState, KpiSkeleton } from '../components/ui/States';
import { useFilterOptions, useUrlFilters } from '../hooks/useFilters';
import { useKpis } from '../hooks/useKpis';
import { useWeatherSeasonal, useWeatherTrends } from '../hooks/useWeather';
import { SEASON_DEFINITION, SEASON_ORDER } from '../utils/constants';
import {
  formatCm,
  formatMm,
  formatMonthYear,
  formatNumber,
  formatPeriodRange,
  formatTempC,
  formatWindKmh,
} from '../utils/format';

export default function Weather() {
  const { filters, setFilter, clearFilters, activeCount } = useUrlFilters();
  const [granularity, setGranularity] = useState<'month' | 'year'>('month');

  const filterOptionsQuery = useFilterOptions();
  const kpisQuery = useKpis(filters);
  const trendsQuery = useWeatherTrends(filters, { granularity });
  const monthlyAllYearsQuery = useWeatherTrends(filters, { granularity: 'month' });
  const seasonalByLocQuery = useWeatherSeasonal(filters, { groupBy: 'location' });

  const kpis = kpisQuery.data?.data;
  const periodLabel = formatPeriodRange(kpis?.weather.period_from, kpis?.weather.period_to);

  const trendsData = (trendsQuery.data?.data ?? []).map((pt) => ({
    ...pt,
    label:
      granularity === 'month' && pt.month
        ? formatMonthYear(pt.year, pt.month)
        : String(pt.year),
  }));

  const heatmapCells = (monthlyAllYearsQuery.data?.data ?? [])
    .filter((pt) => pt.month !== undefined)
    .map((pt) => ({
      year: pt.year,
      month: pt.month!,
      value: pt.total_precipitation_mm ?? 0,
    }));

  // Transform seasonal-by-location rows into chart series per season
  const seasonalRaw = seasonalByLocQuery.data?.data ?? [];
  const locationNames = [...new Set(seasonalRaw.map((r) => r.location_name ?? '').filter(Boolean))];
  const seasonalChartData = SEASON_ORDER.map((season) => {
    const row: Record<string, string | number | null> = { season };
    for (const loc of locationNames) {
      const match = seasonalRaw.find((r) => r.season === season && r.location_name === loc);
      row[loc] = match?.avg_temp_c ?? null;
    }
    return row;
  });

  const filterSummary = Object.entries(filters)
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');

  return (
    <PageShell
      greeting="sun, rain, snow & mountain winds"
      title="Weather Analytics"
      subtitle="Historical daily weather observations from the Open-Meteo Archive across seven Gilgit, Hunza & KKH stations."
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
      {/* FR-4.6 Weather KPIs with cute icons + exact units */}
      {kpisQuery.isLoading ? (
        <KpiSkeleton count={4} />
      ) : kpisQuery.isError ? (
        <ErrorState error={kpisQuery.error} onRetry={() => kpisQuery.refetch()} />
      ) : kpis ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Weather summary KPIs">
          <KpiCard
            label="Average Temperature"
            value={formatNumber(kpis.weather.avg_temp_c, 1)}
            unit="°C"
            icon={<WeatherIcon kind="temp" />}
            tone="blush"
            sourceNote={`Max avg ${formatTempC(kpis.weather.avg_temp_max_c)} · Min avg ${formatTempC(kpis.weather.avg_temp_min_c)}`}
          />
          <KpiCard
            label="Total Precipitation"
            value={formatNumber(kpis.weather.total_precipitation_mm, 1)}
            unit="mm"
            icon={<WeatherIcon kind="rain" />}
            tone="sky"
            sourceNote={`Daily avg ${formatMm(kpis.weather.avg_precipitation_mm)}`}
          />
          <KpiCard
            label="Total Snowfall"
            value={formatNumber(kpis.weather.total_snowfall_cm, 1)}
            unit="cm"
            icon={<WeatherIcon kind="snow" />}
            tone="lavender"
            sourceNote={`Recorded (> 0 cm) on ${formatNumber(kpis.weather.snowfall_days)} of ${formatNumber(kpis.weather.total_weather_observations)} days`}
          />
          <KpiCard
            label="Average Max Wind Speed"
            value={formatNumber(kpis.weather.avg_wind_max_kmh, 1)}
            unit="km/h"
            icon={<WeatherIcon kind="wind" />}
            tone="sage"
            sourceNote={`Peak recorded: ${formatWindKmh(kpis.weather.peak_wind_max_kmh)}`}
          />
        </section>
      ) : null}

      {/* FR-4.2 Temperature trends (avg + min/max) */}
      {trendsQuery.isLoading ? (
        <ChartSkeleton />
      ) : trendsQuery.isError ? (
        <ErrorState error={trendsQuery.error} onRetry={() => trendsQuery.refetch()} compact />
      ) : trendsData.length === 0 ? (
        <EmptyState activeFilterSummary={filterSummary} onClearFilters={clearFilters} />
      ) : (
        <>
          <ChartCard
            title="Temperature Trends (Min, Average & Max)"
            subtitle="Daily temperatures aggregated by month or year across the active filters."
            periodLabel={periodLabel}
            recordCount={trendsQuery.data?.meta.count}
            dataNote="Source: FactWeatherDaily (Open-Meteo Historical Archive)"
            legends={[
              { label: 'Avg Max (°C)', color: CHART_COLORS.honey },
              { label: 'Avg Mean (°C)', color: CHART_COLORS.blush },
              { label: 'Avg Min (°C)', color: CHART_COLORS.sky },
            ]}
            headerRight={
              <div className="inline-flex rounded-full border border-line bg-ivory p-0.5 text-[12px] font-semibold">
                <button
                  type="button"
                  onClick={() => setGranularity('month')}
                  className={`px-3 py-1 rounded-full cursor-pointer ${
                    granularity === 'month' ? 'bg-blush text-forest' : 'text-forest-muted'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setGranularity('year')}
                  className={`px-3 py-1 rounded-full cursor-pointer ${
                    granularity === 'year' ? 'bg-blush text-forest' : 'text-forest-muted'
                  }`}
                >
                  Yearly
                </button>
              </div>
            }
          >
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendsData} margin={{ top: 10, right: 16, bottom: 10, left: 0 }}>
                  <CartesianGrid {...GRID_STYLE} />
                  <XAxis dataKey="label" tick={AXIS_TICK_STYLE} minTickGap={22} />
                  <YAxis tick={AXIS_TICK_STYLE} unit=" °C" width={54} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    formatter={(val: number, name: string) => [formatTempC(val), name]}
                  />
                  <Line
                    type="monotone"
                    dataKey="avg_temp_max_c"
                    name="Avg Max"
                    stroke={CHART_COLORS.honey}
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="avg_temp_c"
                    name="Avg Mean"
                    stroke={CHART_COLORS.blush}
                    strokeWidth={2.5}
                    dot={{ r: 2.5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="avg_temp_min_c"
                    name="Avg Min"
                    stroke={CHART_COLORS.sky}
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          {/* FR-4.3 Precipitation bars + Month × Year Heatmap */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard
              title="Precipitation Over Time"
              subtitle="Total precipitation (mm) per period."
              periodLabel={periodLabel}
              recordCount={trendsQuery.data?.meta.count}
              dataNote="Source: FactWeatherDaily.precipitation_mm"
              legends={[{ label: 'Precipitation (mm)', color: CHART_COLORS.sky }]}
            >
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trendsData} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                    <CartesianGrid {...GRID_STYLE} />
                    <XAxis dataKey="label" tick={AXIS_TICK_STYLE} minTickGap={22} />
                    <YAxis tick={AXIS_TICK_STYLE} unit=" mm" width={62} />
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      formatter={(val: number) => [formatMm(val), 'Precipitation']}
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

            <ChartCard
              title="Precipitation Heatmap (Month × Year)"
              subtitle="Cumulative precipitation intensity (mm) across calendar months."
              periodLabel={periodLabel}
              recordCount={monthlyAllYearsQuery.data?.meta.count}
              dataNote="Source: FactWeatherDaily.precipitation_mm"
            >
              <HeatmapCard cells={heatmapCells} unit="mm" tone="sky" />
            </ChartCard>
          </div>

          {/* FR-4.4 Snowfall & Wind Speed (both populated in warehouse) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard
              title="Snowfall Analysis"
              subtitle="Total snowfall (cm) per period. Most station-days record 0 cm (sparse outside winter & high passes)."
              periodLabel={periodLabel}
              recordCount={trendsQuery.data?.meta.count}
              dataNote="Source: FactWeatherDaily.snowfall_cm (0 NULLs)"
              legends={[{ label: 'Total Snowfall (cm)', color: CHART_COLORS.lavender }]}
            >
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trendsData} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                    <CartesianGrid {...GRID_STYLE} />
                    <XAxis dataKey="label" tick={AXIS_TICK_STYLE} minTickGap={22} />
                    <YAxis tick={AXIS_TICK_STYLE} unit=" cm" width={62} />
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      formatter={(val: number) => [formatCm(val), 'Total Snowfall']}
                    />
                    <Bar
                      dataKey="total_snowfall_cm"
                      fill={CHART_COLORS.lavender}
                      radius={BAR_RADIUS_TOP}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Maximum Wind Speed Analysis"
              subtitle="Average daily maximum wind speed at 10 m (km/h)."
              periodLabel={periodLabel}
              recordCount={trendsQuery.data?.meta.count}
              dataNote="Source: FactWeatherDaily.wind_speed_max_kmh (0 NULLs)"
              legends={[{ label: 'Avg Max Wind (km/h)', color: CHART_COLORS.sage }]}
            >
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendsData} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                    <CartesianGrid {...GRID_STYLE} />
                    <XAxis dataKey="label" tick={AXIS_TICK_STYLE} minTickGap={22} />
                    <YAxis tick={AXIS_TICK_STYLE} unit=" km/h" width={68} />
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      formatter={(val: number) => [formatWindKmh(val), 'Avg Max Wind']}
                    />
                    <Line
                      type="monotone"
                      dataKey="avg_wind_max_kmh"
                      stroke={CHART_COLORS.sage}
                      strokeWidth={2}
                      dot={{ r: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>
        </>
      )}

      {/* FR-4.5 Seasonal comparison across locations */}
      {seasonalByLocQuery.isLoading ? (
        <ChartSkeleton />
      ) : seasonalByLocQuery.isError ? (
        <ErrorState error={seasonalByLocQuery.error} onRetry={() => seasonalByLocQuery.refetch()} compact />
      ) : locationNames.length > 0 ? (
        <ChartCard
          title="Seasonal Temperature Comparison by Location"
          subtitle={SEASON_DEFINITION}
          periodLabel={periodLabel}
          dataNote="Source: FactWeatherDaily joined with DimLocation & DimDate"
          legends={locationNames.slice(0, 5).map((name, i) => ({
            label: name,
            color: CHART_SERIES_ORDER[i % CHART_SERIES_ORDER.length],
          }))}
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={seasonalChartData} margin={{ top: 10, right: 12, bottom: 8, left: 0 }}>
                <CartesianGrid {...GRID_STYLE} />
                <XAxis dataKey="season" tick={AXIS_TICK_STYLE} />
                <YAxis tick={AXIS_TICK_STYLE} unit=" °C" width={54} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(val: number, name: string) => [formatTempC(val), name]}
                />
                {locationNames.slice(0, 5).map((name, i) => (
                  <Bar
                    key={name}
                    dataKey={name}
                    fill={CHART_SERIES_ORDER[i % CHART_SERIES_ORDER.length]}
                    radius={BAR_RADIUS_TOP}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
          {locationNames.length > 5 && (
            <p className="text-[12px] text-forest-muted mt-2">
              Showing up to 5 locations simultaneously for palette readability; use the Location filter above to inspect individual stations.
            </p>
          )}
        </ChartCard>
      ) : null}
    </PageShell>
  );
}
