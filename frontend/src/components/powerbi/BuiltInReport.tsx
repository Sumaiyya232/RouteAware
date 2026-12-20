/**
 * Built-in versions of the four project.pbix report pages.
 *
 * For when the report can't be embedded (for example, Publish to web is
 * switched off for a student account). Every number here comes live from the
 * same RouteAware warehouse the PBIX reads, through the read-only API. Nothing
 * is hard-coded. Each page mirrors the KPIs, visuals and slicers listed for it in
 * utils/constants.ts.
 */
import { useMemo, useState, type ReactNode } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import {
  Clock,
  CloudRain,
  Compass,
  Construction,
  Database,
  MapPin,
  Route as RouteIcon,
  Ruler,
  Thermometer,
  ThermometerSnowflake,
  ThermometerSun,
} from 'lucide-react';
import type { FilterState, WeatherTrendPoint } from '../../api/types';
import { useFilterOptions } from '../../hooks/useFilters';
import { useKpis } from '../../hooks/useKpis';
import { useLocations, useRoutes } from '../../hooks/useRoutes';
import { useWeatherTrends } from '../../hooks/useWeather';
import { useConditionsSummary } from '../../hooks/useConditions';
import { KpiCard } from '../ui/KpiCard';
import { SyntheticBadge } from '../ui/SyntheticBadge';
import { ChartSkeleton, ErrorState, KpiSkeleton } from '../ui/States';
import { ChartCard } from '../charts/ChartCard';
import {
  AXIS_TICK_STYLE,
  BAR_RADIUS_RIGHT,
  BAR_RADIUS_TOP,
  CHART_COLORS,
  GRID_STYLE,
  TOOLTIP_STYLE,
} from '../charts/chartTheme';
import type { PowerBIReportMeta } from '../../utils/constants';
import { formatDurationHours, formatKm, formatMm, formatNumber, formatTempC } from '../../utils/format';

/* ------------------------------------------------------------------ helpers */

interface SlicerOption {
  value: string;
  label: string;
}

function Slicer({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: SlicerOption[];
  onChange: (value: string) => void;
}) {
  return (
    <label htmlFor={id} className="flex flex-col gap-1 min-w-[150px]">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-forest-muted">{label}</span>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`rounded-full border px-3.5 py-2 text-[13px] font-semibold cursor-pointer ${
          value ? 'bg-sage border-sage-600 text-forest' : 'bg-card border-line text-forest'
        }`}
      >
        <option value="">All</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function SlicerBar({ children, onClear, active }: { children: ReactNode; onClear: () => void; active: boolean }) {
  return (
    <div className="journal-card bg-ivory p-4 flex flex-wrap items-end gap-3">
      {children}
      {active && (
        <button
          type="button"
          onClick={onClear}
          className="text-[13px] font-semibold text-forest-muted hover:text-forest underline underline-offset-4 cursor-pointer pb-2"
        >
          Clear slicers
        </button>
      )}
    </div>
  );
}

function KpiRow({ children }: { children: ReactNode }) {
  return <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">{children}</section>;
}

/** Click a bar/point to toggle a slicer value. */
function rowOf<T>(e: unknown): T | undefined {
  return (e as { payload?: T } | undefined)?.payload;
}

interface LocationWeather {
  location_id: string;
  location_name: string;
  record_count: number;
  avg_temp_c: number | null;
  avg_temp_max_c: number | null;
  avg_temp_min_c: number | null;
  total_precipitation_mm: number;
  avg_precipitation_mm: number | null;
  total_snowfall_cm: number;
}

/**
 * Rolls yearly per-location rows up to one row per location.
 * Averages are weighted by the number of daily records; totals are summed.
 */
function aggregateByLocation(rows: WeatherTrendPoint[]): LocationWeather[] {
  const acc = new Map<
    string,
    {
      name: string;
      n: number;
      tw: number;
      tn: number;
      maxw: number;
      maxn: number;
      minw: number;
      minn: number;
      precip: number;
      snow: number;
    }
  >();
  for (const r of rows) {
    if (!r.location_id) continue;
    const a =
      acc.get(r.location_id) ??
      { name: r.location_name ?? r.location_id, n: 0, tw: 0, tn: 0, maxw: 0, maxn: 0, minw: 0, minn: 0, precip: 0, snow: 0 };
    a.n += r.record_count;
    if (r.avg_temp_c !== null) {
      a.tw += r.avg_temp_c * r.record_count;
      a.tn += r.record_count;
    }
    if (r.avg_temp_max_c !== null) {
      a.maxw += r.avg_temp_max_c * r.record_count;
      a.maxn += r.record_count;
    }
    if (r.avg_temp_min_c !== null) {
      a.minw += r.avg_temp_min_c * r.record_count;
      a.minn += r.record_count;
    }
    a.precip += r.total_precipitation_mm ?? 0;
    a.snow += r.total_snowfall_cm ?? 0;
    acc.set(r.location_id, a);
  }
  return [...acc.entries()]
    .map(([id, a]) => ({
      location_id: id,
      location_name: a.name,
      record_count: a.n,
      avg_temp_c: a.tn ? a.tw / a.tn : null,
      avg_temp_max_c: a.maxn ? a.maxw / a.maxn : null,
      avg_temp_min_c: a.minn ? a.minw / a.minn : null,
      total_precipitation_mm: a.precip,
      avg_precipitation_mm: a.n ? a.precip / a.n : null,
      total_snowfall_cm: a.snow,
    }))
    .sort((x, y) => x.location_name.localeCompare(y.location_name));
}

const round = (v: number | null, d = 1) => (v === null ? null : Number(v.toFixed(d)));

/* ---------------------------------------------------------- 1. Route Overview */

function RouteOverviewPage() {
  const routesQuery = useRoutes({});
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [profile, setProfile] = useState('');

  const all = useMemo(() => routesQuery.data?.data ?? [], [routesQuery.data]);
  const routes = useMemo(
    () =>
      all.filter(
        (r) =>
          (!origin || r.origin_name === origin) &&
          (!destination || r.destination_name === destination) &&
          (!profile || r.routing_profile === profile),
      ),
    [all, origin, destination, profile],
  );
  const uniq = (xs: string[]) => [...new Set(xs)].sort().map((v) => ({ value: v, label: v }));

  if (routesQuery.isLoading) return <KpiSkeleton count={4} />;
  if (routesQuery.isError) return <ErrorState error={routesQuery.error} onRetry={() => routesQuery.refetch()} />;

  const n = routes.length;
  const avgDist = n ? routes.reduce((s, r) => s + r.distance_km, 0) / n : null;
  const longest = n ? Math.max(...routes.map((r) => r.distance_km)) : null;
  const avgDur = n ? routes.reduce((s, r) => s + r.estimated_duration_hours, 0) / n : null;
  const chartData = routes.map((r) => ({
    ...r,
    distance: round(r.distance_km, 1),
    duration: round(r.estimated_duration_hours, 2),
  }));

  return (
    <div className="space-y-6">
      <SlicerBar active={Boolean(origin || destination || profile)} onClear={() => (setOrigin(''), setDestination(''), setProfile(''))}>
        <Slicer id="ro-origin" label="Origin name" value={origin} onChange={setOrigin} options={uniq(all.map((r) => r.origin_name))} />
        <Slicer id="ro-dest" label="Destination name" value={destination} onChange={setDestination} options={uniq(all.map((r) => r.destination_name))} />
        <Slicer id="ro-profile" label="Routing profile" value={profile} onChange={setProfile} options={uniq(all.map((r) => r.routing_profile))} />
      </SlicerBar>

      <KpiRow>
        <KpiCard label="Total Routes" value={formatNumber(n)} tone="sage" icon={<Compass className="w-5 h-5" strokeWidth={1.75} />} sourceNote="DimRoute" />
        <KpiCard label="Average Route Distance" value={formatNumber(avgDist, 1)} unit="km" tone="sky" icon={<RouteIcon className="w-5 h-5" strokeWidth={1.75} />} sourceNote="Mean of distance_km" />
        <KpiCard label="Longest Route" value={formatNumber(longest, 1)} unit="km" tone="lavender" icon={<Ruler className="w-5 h-5" strokeWidth={1.75} />} sourceNote="Max of distance_km" />
        <KpiCard label="Average Estimated Duration" value={formatNumber(avgDur, 2)} unit="hrs" tone="blush" icon={<Clock className="w-5 h-5" strokeWidth={1.75} />} sourceNote={`≈ ${formatDurationHours(avgDur)} · estimate only`} />
      </KpiRow>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Route Distance Comparison" subtitle="Distance per corridor (km)." recordCount={n} dataNote="Source: DimRoute (OpenRouteService)">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 40, bottom: 4, left: 10 }}>
                <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="4 4" horizontal={false} />
                <XAxis type="number" tick={AXIS_TICK_STYLE} unit=" km" />
                <YAxis type="category" dataKey="route_name" width={150} tick={AXIS_TICK_STYLE} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [formatKm(v), 'Distance']} />
                <Bar dataKey="distance" fill={CHART_COLORS.sage} radius={BAR_RADIUS_RIGHT}>
                  <LabelList dataKey="distance" position="right" style={{ fill: 'var(--forest-muted)', fontSize: 11 }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Estimated Travel Duration by Route" subtitle="Driving-car estimate per corridor (hours)." recordCount={n} dataNote="Source: DimRoute (OpenRouteService)">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 40, bottom: 4, left: 10 }}>
                <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="4 4" horizontal={false} />
                <XAxis type="number" tick={AXIS_TICK_STYLE} unit=" h" />
                <YAxis type="category" dataKey="route_name" width={150} tick={AXIS_TICK_STYLE} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [formatDurationHours(v), 'Estimated duration']} />
                <Bar dataKey="duration" fill={CHART_COLORS.sky} radius={BAR_RADIUS_RIGHT}>
                  <LabelList dataKey="duration" position="right" style={{ fill: 'var(--forest-muted)', fontSize: 11 }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <section className="journal-card bg-card p-5 sm:p-6 space-y-3">
        <h3 className="font-heading text-[18px] font-semibold text-forest">Route Details</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] text-left">
            <thead className="text-forest-muted">
              <tr className="border-b border-line">
                <th className="py-2 pr-3 font-semibold">Route</th>
                <th className="py-2 px-3 font-semibold">Origin</th>
                <th className="py-2 px-3 font-semibold">Destination</th>
                <th className="py-2 px-3 font-semibold">Distance</th>
                <th className="py-2 px-3 font-semibold">Est. duration</th>
                <th className="py-2 pl-3 font-semibold">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/60 tabular-nums text-forest">
              {routes.map((r) => (
                <tr key={r.route_id} className="hover:bg-ivory transition-colors">
                  <td className="py-2 pr-3 font-semibold">{r.route_id} · {r.route_name}</td>
                  <td className="py-2 px-3">{r.origin_name}</td>
                  <td className="py-2 px-3">{r.destination_name}</td>
                  <td className="py-2 px-3">{formatKm(r.distance_km)}</td>
                  <td className="py-2 px-3">{formatDurationHours(r.estimated_duration_hours)}</td>
                  <td className="py-2 pl-3">{r.routing_profile}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/* -------------------------------------------------------- 2. Weather Analysis */

function WeatherAnalysisPage() {
  const options = useFilterOptions().data?.data;
  const [location, setLocation] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const filters: FilterState = {
    location: location || undefined,
    month: month || undefined,
    year: year || undefined,
  };

  const kpisQuery = useKpis(filters);
  const monthly = useWeatherTrends(filters, { granularity: 'month' });
  const byLocationRaw = useWeatherTrends(filters, { granularity: 'year', groupBy: 'location' });

  const byLocation = useMemo(() => aggregateByLocation(byLocationRaw.data?.data ?? []), [byLocationRaw.data]);
  const monthlyRows = useMemo(() => monthly.data?.data ?? [], [monthly.data]);

  const precipByMonth = useMemo(() => {
    const m = new Map<number, { month: number; month_name: string; total: number }>();
    for (const r of monthlyRows) {
      if (!r.month) continue;
      const a = m.get(r.month) ?? { month: r.month, month_name: (r.month_name ?? '').slice(0, 3), total: 0 };
      a.total += r.total_precipitation_mm ?? 0;
      m.set(r.month, a);
    }
    return [...m.values()].sort((a, b) => a.month - b.month).map((x) => ({ ...x, total: round(x.total, 1) }));
  }, [monthlyRows]);

  const trend = monthlyRows.map((r) => ({
    label: `${(r.month_name ?? '').slice(0, 3)} ${r.year}`,
    max: r.avg_temp_max_c,
    mean: r.avg_temp_c,
    min: r.avg_temp_min_c,
  }));

  const toggleLocation = (id?: string) => id && setLocation((cur) => (cur === id ? '' : id));
  const w = kpisQuery.data?.data.weather;

  return (
    <div className="space-y-6">
      <SlicerBar active={Boolean(location || month || year)} onClear={() => (setLocation(''), setMonth(''), setYear(''))}>
        <Slicer id="wa-loc" label="Location" value={location} onChange={setLocation} options={(options?.locations ?? []).map((l) => ({ value: l.location_id, label: l.location_name }))} />
        <Slicer id="wa-month" label="Month" value={month} onChange={setMonth} options={(options?.months ?? []).map((m) => ({ value: String(m.month), label: m.month_name }))} />
        <Slicer id="wa-year" label="Year" value={year} onChange={setYear} options={(options?.years ?? []).map((y) => ({ value: String(y), label: String(y) }))} />
      </SlicerBar>

      {kpisQuery.isLoading ? (
        <KpiSkeleton count={4} />
      ) : kpisQuery.isError ? (
        <ErrorState error={kpisQuery.error} onRetry={() => kpisQuery.refetch()} />
      ) : w ? (
        <KpiRow>
          <KpiCard label="Total Weather Observations" value={formatNumber(w.total_weather_observations)} tone="sage" icon={<Database className="w-5 h-5" strokeWidth={1.75} />} sourceNote="Daily rows in FactWeatherDaily" />
          <KpiCard label="Avg. Daily High Temperature" value={formatNumber(w.avg_temp_max_c, 1)} unit="°C" tone="blush" icon={<ThermometerSun className="w-5 h-5" strokeWidth={1.75} />} sourceNote="Mean of temp_max_c" />
          <KpiCard label="Avg. Daily Low Temperature" value={formatNumber(w.avg_temp_min_c, 1)} unit="°C" tone="sky" icon={<ThermometerSnowflake className="w-5 h-5" strokeWidth={1.75} />} sourceNote="Mean of temp_min_c" />
          <KpiCard label="Precipitation per Observation" value={formatNumber(w.avg_precipitation_mm, 2)} unit="mm" tone="lavender" icon={<CloudRain className="w-5 h-5" strokeWidth={1.75} />} sourceNote={`Total ${formatMm(w.total_precipitation_mm)}`} />
        </KpiRow>
      ) : null}

      {byLocationRaw.isLoading || monthly.isLoading ? (
        <ChartSkeleton />
      ) : byLocationRaw.isError || monthly.isError ? (
        <ErrorState error={byLocationRaw.error ?? monthly.error} onRetry={() => (byLocationRaw.refetch(), monthly.refetch())} compact />
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard title="Average Temperature by Location" subtitle="Mean daily temperature (°C). Click a bar to slice by that location." dataNote="Source: FactWeatherDaily × DimLocation">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={byLocation.map((l) => ({ ...l, v: round(l.avg_temp_c) }))} layout="vertical" margin={{ top: 4, right: 36, bottom: 4, left: 10 }}>
                    <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="4 4" horizontal={false} />
                    <XAxis type="number" tick={AXIS_TICK_STYLE} unit=" °C" />
                    <YAxis type="category" dataKey="location_name" width={110} tick={AXIS_TICK_STYLE} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [formatTempC(v), 'Avg temperature']} />
                    <Bar dataKey="v" fill={CHART_COLORS.blush} radius={BAR_RADIUS_RIGHT} cursor="pointer" onClick={(e) => toggleLocation(rowOf<LocationWeather>(e)?.location_id)}>
                      <LabelList dataKey="v" position="right" style={{ fill: 'var(--forest-muted)', fontSize: 11 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="Precipitation by Months" subtitle="Total precipitation (mm) per calendar month. Click a column to slice by month." dataNote="Source: FactWeatherDaily × DimDate">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={precipByMonth} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                    <CartesianGrid {...GRID_STYLE} />
                    <XAxis dataKey="month_name" tick={AXIS_TICK_STYLE} interval={0} />
                    <YAxis tick={AXIS_TICK_STYLE} width={56} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [formatMm(v), 'Total precipitation']} />
                    <Bar
                      dataKey="total"
                      fill={CHART_COLORS.sky}
                      radius={BAR_RADIUS_TOP}
                      cursor="pointer"
                      onClick={(e) => {
                        const m = rowOf<{ month: number }>(e)?.month;
                        if (m) setMonth((cur) => (cur === String(m) ? '' : String(m)));
                      }}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <ChartCard
            title="Temperature Trends"
            subtitle="Monthly average of daily high, mean and low temperatures (°C)."
            legends={[
              { label: 'Avg high', color: CHART_COLORS.honey },
              { label: 'Avg mean', color: CHART_COLORS.blush },
              { label: 'Avg low', color: CHART_COLORS.sky },
            ]}
            dataNote="Source: FactWeatherDaily (Open-Meteo Historical Archive)"
          >
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                  <CartesianGrid {...GRID_STYLE} />
                  <XAxis dataKey="label" tick={AXIS_TICK_STYLE} minTickGap={28} />
                  <YAxis tick={AXIS_TICK_STYLE} unit=" °C" width={56} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number, name: string) => [formatTempC(v), name]} />
                  <Line type="monotone" dataKey="max" name="Avg high" stroke={CHART_COLORS.honey} strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="mean" name="Avg mean" stroke={CHART_COLORS.blush} strokeWidth={2.4} dot={false} />
                  <Line type="monotone" dataKey="min" name="Avg low" stroke={CHART_COLORS.sky} strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <ChartCard title="Cumulative Snowfall by Location (cm)" subtitle="Total snowfall per station for the selected slice." dataNote="Source: FactWeatherDaily.snowfall_cm">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byLocation.map((l) => ({ ...l, v: round(l.total_snowfall_cm) }))} margin={{ top: 16, right: 12, bottom: 8, left: 0 }}>
                  <CartesianGrid {...GRID_STYLE} />
                  <XAxis dataKey="location_name" tick={AXIS_TICK_STYLE} interval={0} angle={-20} textAnchor="end" height={48} />
                  <YAxis tick={AXIS_TICK_STYLE} width={56} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [`${formatNumber(v, 1)} cm`, 'Total snowfall']} />
                  <Bar dataKey="v" fill={CHART_COLORS.lavender} radius={BAR_RADIUS_TOP} cursor="pointer" onClick={(e) => toggleLocation(rowOf<LocationWeather>(e)?.location_id)}>
                    <LabelList dataKey="v" position="top" style={{ fill: 'var(--forest-muted)', fontSize: 11 }} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------ 3. Road Disruption Analysis */

function RoadDisruptionPage() {
  const options = useFilterOptions().data?.data;
  const [location, setLocation] = useState('');
  const [type, setType] = useState('');
  const [year, setYear] = useState('');
  const filters: FilterState = {
    location: location || undefined,
    disruptionType: type || undefined,
    year: year || undefined,
  };
  const q = useConditionsSummary(filters);
  const s = q.data?.data;

  const overTime = s
    ? year
      ? s.by_month.map((m) => ({ label: m.month_name.slice(0, 3), count: m.report_count }))
      : s.by_year.map((y) => ({ label: String(y.year), count: y.report_count }))
    : [];

  return (
    <div className="space-y-6">
      <SlicerBar active={Boolean(location || type || year)} onClear={() => (setLocation(''), setType(''), setYear(''))}>
        <Slicer id="rd-loc" label="Location" value={location} onChange={setLocation} options={(options?.locations ?? []).map((l) => ({ value: l.location_id, label: l.location_name }))} />
        <Slicer id="rd-type" label="Disruption type" value={type} onChange={setType} options={(options?.disruptionTypes ?? []).map((t) => ({ value: t.disruption_type, label: t.disruption_type }))} />
        <Slicer id="rd-year" label="Year" value={year} onChange={setYear} options={(options?.years ?? []).map((y) => ({ value: String(y), label: String(y) }))} />
      </SlicerBar>

      {q.isLoading ? (
        <KpiSkeleton count={4} />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : s ? (
        <>
          <KpiRow>
            <KpiCard label="Total Disruption Reports" value={formatNumber(s.totals.total_reports)} tone="blush" icon={<Construction className="w-5 h-5" strokeWidth={1.75} />} badge={<SyntheticBadge />} sourceNote="FactDisruption rows" />
            <KpiCard label="Verified Disruption Reports" value={formatNumber(s.totals.verified_reports)} tone="sage" icon={<Construction className="w-5 h-5" strokeWidth={1.75} />} sourceNote="is_synthetic = 0" />
            <KpiCard label="Synthetic Disruption Reports" value={formatNumber(s.totals.synthetic_reports)} tone="danger" icon={<Construction className="w-5 h-5" strokeWidth={1.75} />} sourceNote="is_synthetic = 1 (simulated)" />
            <KpiCard label="Average Disruption Duration" value={formatNumber(s.totals.avg_duration_hours, 1)} unit="hrs" tone="lavender" icon={<Clock className="w-5 h-5" strokeWidth={1.75} />} sourceNote="Mean of duration_hours" />
          </KpiRow>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard title={year ? `Disruption Reports over ${year}` : 'Disruption Reports over Time'} subtitle={year ? 'Reports per month in the selected year.' : 'Reports per year. Pick a year to see months.'} badge={<SyntheticBadge />} dataNote="Source: FactDisruption × DimDate">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={overTime} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
                    <CartesianGrid {...GRID_STYLE} />
                    <XAxis dataKey="label" tick={AXIS_TICK_STYLE} />
                    <YAxis tick={AXIS_TICK_STYLE} allowDecimals={false} width={40} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [`${v} reports`, 'Reports']} />
                    <Line type="monotone" dataKey="count" stroke={CHART_COLORS.closure} strokeWidth={2.5} dot={{ r: 3.5 }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="Disruption Reports by Type" subtitle="Click a column to slice by type." badge={<SyntheticBadge />} dataNote="Source: FactDisruption × DimDisruptionType">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={s.by_type} margin={{ top: 16, right: 12, bottom: 24, left: 0 }}>
                    <CartesianGrid {...GRID_STYLE} />
                    <XAxis dataKey="disruption_type" tick={AXIS_TICK_STYLE} interval={0} angle={-18} textAnchor="end" height={50} />
                    <YAxis tick={AXIS_TICK_STYLE} allowDecimals={false} width={40} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [`${v} reports`, 'Reports']} />
                    <Bar
                      dataKey="report_count"
                      fill={CHART_COLORS.closure}
                      radius={BAR_RADIUS_TOP}
                      cursor="pointer"
                      onClick={(e) => {
                        const t = rowOf<{ disruption_type: string }>(e)?.disruption_type;
                        if (t) setType((cur) => (cur === t ? '' : t));
                      }}
                    >
                      <LabelList dataKey="report_count" position="top" style={{ fill: 'var(--forest-muted)', fontSize: 11 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="Disruption Reports by Location" subtitle="Click a bar to slice by location." badge={<SyntheticBadge />} dataNote="Source: FactDisruption × DimLocation">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={s.by_location} layout="vertical" margin={{ top: 4, right: 36, bottom: 4, left: 10 }}>
                    <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="4 4" horizontal={false} />
                    <XAxis type="number" tick={AXIS_TICK_STYLE} allowDecimals={false} />
                    <YAxis type="category" dataKey="location_name" width={110} tick={AXIS_TICK_STYLE} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [`${v} reports`, 'Reports']} />
                    <Bar
                      dataKey="report_count"
                      fill={CHART_COLORS.closure}
                      radius={BAR_RADIUS_RIGHT}
                      cursor="pointer"
                      onClick={(e) => {
                        const id = rowOf<{ location_id: string }>(e)?.location_id;
                        if (id) setLocation((cur) => (cur === id ? '' : id));
                      }}
                    >
                      <LabelList dataKey="report_count" position="right" style={{ fill: 'var(--forest-muted)', fontSize: 11 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="Average Disruption Duration by Location" subtitle="Mean duration of reports (hours)." badge={<SyntheticBadge />} dataNote="Source: FactDisruption.duration_hours">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={s.by_location.map((l) => ({ ...l, v: round(l.avg_duration_hours) }))} layout="vertical" margin={{ top: 4, right: 36, bottom: 4, left: 10 }}>
                    <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="4 4" horizontal={false} />
                    <XAxis type="number" tick={AXIS_TICK_STYLE} unit=" h" />
                    <YAxis type="category" dataKey="location_name" width={110} tick={AXIS_TICK_STYLE} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [`${formatNumber(v, 1)} h`, 'Avg duration']} />
                    <Bar dataKey="v" fill={CHART_COLORS.lavender} radius={BAR_RADIUS_RIGHT}>
                      <LabelList dataKey="v" position="right" style={{ fill: 'var(--forest-muted)', fontSize: 11 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>
        </>
      ) : null}
    </div>
  );
}

/* ------------------------------------- 4. Integrated Route & Weather Insights */

function IntegratedInsightsPage() {
  const options = useFilterOptions().data?.data;
  const [location, setLocation] = useState('');
  const [year, setYear] = useState('');
  const filters: FilterState = { location: location || undefined, year: year || undefined };

  const locationsQuery = useLocations();
  const weatherQuery = useWeatherTrends(filters, { granularity: 'year', groupBy: 'location' });
  const disruptionQuery = useConditionsSummary(filters);

  const byLocation = useMemo(() => aggregateByLocation(weatherQuery.data?.data ?? []), [weatherQuery.data]);
  const allLocations = locationsQuery.data?.data ?? [];
  const shownLocations = location ? allLocations.filter((l) => l.location_id === location) : allLocations;

  if (locationsQuery.isLoading || weatherQuery.isLoading || disruptionQuery.isLoading) return <KpiSkeleton count={4} />;
  const err = locationsQuery.error ?? weatherQuery.error ?? disruptionQuery.error;
  if (err) {
    return (
      <ErrorState
        error={err}
        onRetry={() => (locationsQuery.refetch(), weatherQuery.refetch(), disruptionQuery.refetch())}
      />
    );
  }

  const totalObs = byLocation.reduce((s, l) => s + l.record_count, 0);
  const withWeather = byLocation.filter((l) => l.record_count > 0).length;
  const withDisruptions = (disruptionQuery.data?.data.by_location ?? []).filter((l) => l.report_count > 0).length;
  const scatter = byLocation.map((l) => ({
    name: l.location_name,
    location_id: l.location_id,
    temp: round(l.avg_temp_c, 2),
    precip: round(l.avg_precipitation_mm, 2),
  }));
  const toggleLocation = (id?: string) => id && setLocation((cur) => (cur === id ? '' : id));

  return (
    <div className="space-y-6">
      <SlicerBar active={Boolean(location || year)} onClear={() => (setLocation(''), setYear(''))}>
        <Slicer id="ii-loc" label="Location" value={location} onChange={setLocation} options={(options?.locations ?? []).map((l) => ({ value: l.location_id, label: l.location_name }))} />
        <Slicer id="ii-year" label="Year" value={year} onChange={setYear} options={(options?.years ?? []).map((y) => ({ value: String(y), label: String(y) }))} />
      </SlicerBar>

      <KpiRow>
        <KpiCard label="Total Locations" value={formatNumber(shownLocations.length)} tone="sage" icon={<MapPin className="w-5 h-5" strokeWidth={1.75} />} sourceNote="DimLocation" />
        <KpiCard label="Total Weather Observations" value={formatNumber(totalObs)} tone="sky" icon={<Database className="w-5 h-5" strokeWidth={1.75} />} sourceNote="Daily rows for this slice" />
        <KpiCard label="Locations with Weather Data" value={formatNumber(withWeather)} tone="lavender" icon={<Thermometer className="w-5 h-5" strokeWidth={1.75} />} sourceNote="≥ 1 daily observation" />
        <KpiCard label="Locations with Disruption Reports" value={formatNumber(withDisruptions)} tone="blush" icon={<Construction className="w-5 h-5" strokeWidth={1.75} />} badge={<SyntheticBadge />} sourceNote="≥ 1 report (synthetic)" />
      </KpiRow>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Temperature vs Precipitation" subtitle="Each dot is a station: mean temperature (°C) against mean daily precipitation (mm). Click a dot to slice." dataNote="Source: FactWeatherDaily × DimLocation">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 12, right: 24, bottom: 16, left: 0 }}>
                <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="4 4" />
                <XAxis type="number" dataKey="temp" name="Avg temperature" unit=" °C" tick={AXIS_TICK_STYLE} domain={['auto', 'auto']} />
                <YAxis type="number" dataKey="precip" name="Avg daily precipitation" unit=" mm" tick={AXIS_TICK_STYLE} width={60} domain={['auto', 'auto']} />
                <ZAxis range={[140, 140]} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  cursor={{ strokeDasharray: '4 4' }}
                  formatter={(v: number, name: string) => [v, name]}
                  labelFormatter={() => ''}
                />
                <Scatter data={scatter} fill={CHART_COLORS.sage} cursor="pointer" onClick={(e) => toggleLocation(rowOf<{ location_id: string }>(e)?.location_id ?? (e as { location_id?: string }).location_id)}>
                  {scatter.map((p) => (
                    <Cell key={p.location_id} fill={!location || location === p.location_id ? CHART_COLORS.sage : CHART_COLORS.grid} />
                  ))}
                  <LabelList dataKey="name" position="top" style={{ fill: 'var(--forest-muted)', fontSize: 11 }} />
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Average Temperature by Location" subtitle="Mean daily temperature (°C)." dataNote="Source: FactWeatherDaily × DimLocation">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byLocation.map((l) => ({ ...l, v: round(l.avg_temp_c) }))} layout="vertical" margin={{ top: 4, right: 36, bottom: 4, left: 10 }}>
                <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="4 4" horizontal={false} />
                <XAxis type="number" tick={AXIS_TICK_STYLE} unit=" °C" />
                <YAxis type="category" dataKey="location_name" width={110} tick={AXIS_TICK_STYLE} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [formatTempC(v), 'Avg temperature']} />
                <Bar dataKey="v" fill={CHART_COLORS.blush} radius={BAR_RADIUS_RIGHT}>
                  <LabelList dataKey="v" position="right" style={{ fill: 'var(--forest-muted)', fontSize: 11 }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Average Precipitation by Location" subtitle="Mean daily precipitation (mm)." dataNote="Source: FactWeatherDaily.precipitation_mm">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byLocation.map((l) => ({ ...l, v: round(l.avg_precipitation_mm, 2) }))} margin={{ top: 16, right: 12, bottom: 8, left: 0 }}>
                <CartesianGrid {...GRID_STYLE} />
                <XAxis dataKey="location_name" tick={AXIS_TICK_STYLE} interval={0} angle={-20} textAnchor="end" height={48} />
                <YAxis tick={AXIS_TICK_STYLE} width={48} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [`${formatNumber(v, 2)} mm`, 'Avg daily precipitation']} />
                <Bar dataKey="v" fill={CHART_COLORS.sky} radius={BAR_RADIUS_TOP}>
                  <LabelList dataKey="v" position="top" style={{ fill: 'var(--forest-muted)', fontSize: 11 }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Weather Observation Coverage" subtitle="Daily weather records per station." recordCount={totalObs} dataNote="Source: FactWeatherDaily">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byLocation} margin={{ top: 16, right: 12, bottom: 8, left: 0 }}>
                <CartesianGrid {...GRID_STYLE} />
                <XAxis dataKey="location_name" tick={AXIS_TICK_STYLE} interval={0} angle={-20} textAnchor="end" height={48} />
                <YAxis tick={AXIS_TICK_STYLE} width={48} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [`${formatNumber(v)} days`, 'Observations']} />
                <Bar dataKey="record_count" fill={CHART_COLORS.sage} radius={BAR_RADIUS_TOP}>
                  <LabelList dataKey="record_count" position="top" style={{ fill: 'var(--forest-muted)', fontSize: 11 }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------- entry */

export function BuiltInReport({ report }: { report: PowerBIReportMeta }) {
  switch (report.key) {
    case 'route-overview':
      return <RouteOverviewPage />;
    case 'weather-analysis':
      return <WeatherAnalysisPage />;
    case 'road-disruption':
      return <RoadDisruptionPage />;
    case 'integrated-insights':
      return <IntegratedInsightsPage />;
    default:
      return null;
  }
}
