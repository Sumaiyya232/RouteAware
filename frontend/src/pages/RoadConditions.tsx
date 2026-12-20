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
import { AlertCircle, ChevronLeft, ChevronRight, FlaskConical } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { FilterBar } from '../components/ui/FilterBar';
import { KpiCard } from '../components/ui/KpiCard';
import { WeatherIcon } from '../components/ui/WeatherIcon';
import { SyntheticBadge } from '../components/ui/SyntheticBadge';
import { Pill } from '../components/ui/Pill';
import { ChartCard } from '../components/charts/ChartCard';
import {
  AXIS_TICK_STYLE,
  BAR_RADIUS_RIGHT,
  BAR_RADIUS_TOP,
  CHART_COLORS,
  GRID_STYLE,
  TOOLTIP_STYLE,
} from '../components/charts/chartTheme';
import { ChartSkeleton, EmptyState, ErrorState, KpiSkeleton } from '../components/ui/States';
import { useFilterOptions, useUrlFilters } from '../hooks/useFilters';
import { useConditionsReports, useConditionsSummary } from '../hooks/useConditions';
import { useWeatherTrends } from '../hooks/useWeather';
import { SEPARATION_NOTICE, SYNTHETIC_NOTICE } from '../utils/constants';
import {
  formatDateShort,
  formatHoursDecimal,
  formatMm,
  formatNumber,
  formatTempC,
} from '../utils/format';

export default function RoadConditions() {
  const { filters, setFilter, clearFilters, activeCount } = useUrlFilters();
  // Click a bar to drill into it; click the same bar again to clear that filter.
  const toggleFilter = (key: 'location' | 'month' | 'disruptionType', value: string | number | undefined) => {
    if (value === undefined || value === null) return;
    const v = String(value);
    setFilter(key, filters[key] === v ? undefined : v);
  };
  const rowOf = <T,>(e: unknown) => (e as { payload?: T } | undefined)?.payload;
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState('date_desc');
  const [showSideBySide, setShowSideBySide] = useState(false);

  const filterOptionsQuery = useFilterOptions();
  const summaryQuery = useConditionsSummary(filters);
  const reportsQuery = useConditionsReports(filters, { page, pageSize: 12, sort });
  const weatherQuery = useWeatherTrends(filters, { granularity: 'year' });

  const summary = summaryQuery.data?.data;
  const reports = reportsQuery.data?.data ?? [];
  const reportsMeta = reportsQuery.data?.meta;

  const filterSummary = Object.entries(filters)
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');

  return (
    <PageShell
      greeting="separate from weather observations"
      title="Road Conditions"
      subtitle="Recorded disruption and accessibility events along Gilgit, Hunza & KKH corridors."
      topBarContent={
        <FilterBar
          options={filterOptionsQuery.data?.data}
          filters={filters}
          onChange={(k, v) => {
            setPage(1);
            setFilter(k, v);
          }}
          onClear={() => {
            setPage(1);
            clearFilters();
          }}
          activeCount={activeCount}
          showDisruptionType
          disabled={filterOptionsQuery.isError}
        />
      }
    >
      {/* FR-5.5 Prominent Separation & Synthetic Disclosure Banners */}
      <div className="space-y-3">
        <div
          role="note"
          className="journal-card bg-sky-100 border-sky p-4 flex items-start gap-3 text-[13px] text-forest leading-relaxed"
        >
          <AlertCircle className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
          <p>{SEPARATION_NOTICE}</p>
        </div>

        <div
          role="note"
          className="journal-card bg-danger-soft-100 border-danger-soft p-4 flex items-start gap-3 text-[13px] text-forest leading-relaxed"
        >
          <FlaskConical className="w-5 h-5 text-forest shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
          <p>{SYNTHETIC_NOTICE}</p>
        </div>
      </div>

      {/* FR-5.1 KPIs */}
      {summaryQuery.isLoading ? (
        <KpiSkeleton count={4} />
      ) : summaryQuery.isError ? (
        <ErrorState error={summaryQuery.error} onRetry={() => summaryQuery.refetch()} />
      ) : summary ? (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Road condition KPIs">
            <KpiCard
              label="Total Reports"
              value={formatNumber(summary.totals.total_reports)}
              unit="events"
              icon={<WeatherIcon kind="barrier" />}
              tone="danger"
              badge={<SyntheticBadge isSynthetic={summary.totals.synthetic_reports > 0} />}
              sourceNote={`${summary.totals.verified_reports} verified · ${summary.totals.synthetic_reports} synthetic`}
            />
            <KpiCard
              label="Locations Affected"
              value={formatNumber(summary.totals.locations_affected)}
              icon={<WeatherIcon kind="barrier" />}
              tone="ivory"
              sourceNote="Distinct DimLocation IDs in events"
            />
            <KpiCard
              label="Most Affected Month"
              value={summary.totals.most_affected_month ?? '—'}
              icon={<WeatherIcon kind="barrier" />}
              tone="blush"
              sourceNote={
                summary.totals.most_affected_month
                  ? `${summary.totals.most_affected_month_count} events recorded`
                  : 'No events for current filters'
              }
            />
            <KpiCard
              label="Average Event Duration"
              value={formatNumber(summary.totals.avg_duration_hours, 1)}
              unit="hours"
              icon={<WeatherIcon kind="barrier" />}
              tone="sage"
              sourceNote="Average duration_hours in FactDisruption"
            />
          </section>

          {summary.totals.total_reports === 0 ? (
            <EmptyState
              title="No road-condition events match these filters"
              activeFilterSummary={filterSummary}
              onClearFilters={clearFilters}
            />
          ) : (
            <>
              {/* FR-5.2 By location + by month */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartCard
                  title="Reports by Location"
                  subtitle="Event counts per corridor station. Click a bar to filter the page."
                  badge={<SyntheticBadge />}
                  recordCount={summary.totals.total_reports}
                  dataNote="Source: FactDisruption (is_synthetic = 1)"
                >
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={summary.by_location}
                        layout="vertical"
                        margin={{ top: 4, right: 16, bottom: 4, left: 10 }}
                      >
                        <CartesianGrid stroke={CHART_COLORS.grid} strokeDasharray="4 4" horizontal={false} />
                        <XAxis type="number" tick={AXIS_TICK_STYLE} allowDecimals={false} />
                        <YAxis type="category" dataKey="location_name" width={118} tick={AXIS_TICK_STYLE} />
                        <Tooltip
                          contentStyle={TOOLTIP_STYLE}
                          formatter={(val: number) => [`${val} events`, 'Synthetic reports']}
                        />
                        <Bar
                          dataKey="report_count"
                          fill={CHART_COLORS.closure}
                          radius={BAR_RADIUS_RIGHT}
                          cursor="pointer"
                          onClick={(e) => toggleFilter('location', rowOf<{ location_id: string }>(e)?.location_id)}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartCard>

                <ChartCard
                  title="Reports by Month"
                  subtitle="Monthly distribution of simulated event records. Click a bar to filter."
                  badge={<SyntheticBadge />}
                  recordCount={summary.totals.total_reports}
                  dataNote="Source: FactDisruption joined with DimDate"
                >
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={summary.by_month}
                        margin={{ top: 8, right: 12, bottom: 24, left: 0 }}
                      >
                        <CartesianGrid {...GRID_STYLE} />
                        <XAxis
                          dataKey="month_name"
                          tick={AXIS_TICK_STYLE}
                          interval={0}
                          angle={-30}
                          textAnchor="end"
                          height={54}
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
                          cursor="pointer"
                          onClick={(e) => toggleFilter('month', rowOf<{ month: number }>(e)?.month)}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartCard>
              </div>

              {/* FR-5.3 By Type + FR-5.4 Yearly Trend */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ChartCard
                  title="Reports by Category"
                  subtitle="Breakdown by disruption_type (DimDisruptionType). Click a bar to filter."
                  badge={<SyntheticBadge />}
                  recordCount={summary.totals.total_reports}
                  dataNote="Source: FactDisruption"
                >
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={summary.by_type}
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
                          formatter={(val: number) => [`${val} events`, 'Synthetic reports']}
                        />
                        <Bar
                          dataKey="report_count"
                          fill={CHART_COLORS.closure}
                          radius={BAR_RADIUS_TOP}
                          cursor="pointer"
                          onClick={(e) =>
                            toggleFilter('disruptionType', rowOf<{ disruption_type: string }>(e)?.disruption_type)
                          }
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartCard>

                <ChartCard
                  title="Annual Trend of Reports"
                  subtitle="Count of recorded synthetic events per year."
                  badge={<SyntheticBadge />}
                  recordCount={summary.totals.total_reports}
                  dataNote="Source: FactDisruption joined with DimDate.year"
                >
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={summary.by_year}
                        margin={{ top: 8, right: 16, bottom: 8, left: 0 }}
                      >
                        <CartesianGrid {...GRID_STYLE} />
                        <XAxis dataKey="year" tick={AXIS_TICK_STYLE} />
                        <YAxis tick={AXIS_TICK_STYLE} allowDecimals={false} width={44} />
                        <Tooltip
                          contentStyle={TOOLTIP_STYLE}
                          formatter={(val: number) => [`${val} events`, 'Synthetic reports']}
                        />
                        <Line
                          type="monotone"
                          dataKey="report_count"
                          stroke={CHART_COLORS.closure}
                          strokeWidth={2.5}
                          dot={{ r: 4, fill: CHART_COLORS.closure }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </ChartCard>
              </div>

              {/* Status & Severity Pills Summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="journal-card bg-ivory p-5 space-y-3">
                  <h3 className="font-heading text-[16px] font-semibold text-forest">
                    By Road Status
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {summary.by_road_status.map((item) => (
                      <Pill key={item.road_status} tone="cream">
                        {item.road_status}: <strong className="tabular-nums">{item.report_count}</strong>
                      </Pill>
                    ))}
                  </div>
                </div>
                <div className="journal-card bg-ivory p-5 space-y-3">
                  <h3 className="font-heading text-[16px] font-semibold text-forest">
                    By Severity
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {summary.by_severity.map((item) => (
                      <Pill key={item.severity} tone="danger">
                        {item.severity}: <strong className="tabular-nums">{item.report_count}</strong>
                      </Pill>
                    ))}
                  </div>
                </div>
              </div>

              {/* FR-5.6 Optional Side-by-Side Weather vs Reports (never combined, no risk score!) */}
              <section className="journal-card bg-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-heading text-[18px] font-semibold text-forest">
                      Side-by-Side Period View (Weather vs. Reports)
                    </h3>
                    <p className="text-[13px] text-forest-muted">
                      Shown in two separate panels for reference only — no combined or derived &ldquo;closure risk&rdquo; score is computed.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowSideBySide((v) => !v)}
                    className="btn-pill btn-cream text-[13px] py-1.5 px-4"
                    aria-pressed={showSideBySide}
                  >
                    {showSideBySide ? 'Hide side-by-side' : 'Show side-by-side'}
                  </button>
                </div>

                {showSideBySide && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
                    <div className="rounded-[16px] border border-line bg-sky-100/50 p-4 space-y-2">
                      <p className="text-[13px] font-semibold text-forest">
                        Annual Precipitation (mm) — Weather Observations
                      </p>
                      <div className="h-52">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={weatherQuery.data?.data ?? []}>
                            <CartesianGrid {...GRID_STYLE} />
                            <XAxis dataKey="year" tick={AXIS_TICK_STYLE} />
                            <YAxis tick={AXIS_TICK_STYLE} unit=" mm" width={62} />
                            <Tooltip
                              contentStyle={TOOLTIP_STYLE}
                              formatter={(val: number, name: string) =>
                                name === 'total_precipitation_mm'
                                  ? [formatMm(val), 'Precipitation']
                                  : [formatTempC(val), 'Avg Temp']
                              }
                            />
                            <Bar
                              dataKey="total_precipitation_mm"
                              fill={CHART_COLORS.sky}
                              radius={BAR_RADIUS_TOP}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="rounded-[16px] border border-danger-soft bg-danger-soft-100/50 p-4 space-y-2">
                      <p className="text-[13px] font-semibold text-forest">
                        Annual Synthetic Disruption Events — FactDisruption
                      </p>
                      <div className="h-52">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={summary.by_year}>
                            <CartesianGrid {...GRID_STYLE} />
                            <XAxis dataKey="year" tick={AXIS_TICK_STYLE} />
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
                    </div>
                  </div>
                )}
              </section>
            </>
          )}
        </>
      ) : null}

      {/* FR-5.3 Sortable, Paginated Reports Table */}
      <section className="journal-card bg-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-heading text-[20px] font-semibold text-forest">
                Event Log
              </h3>
              <SyntheticBadge />
            </div>
            <p className="text-[13px] text-forest-muted mt-0.5">
              {reportsMeta?.total !== undefined
                ? `Showing ${reports.length} of ${reportsMeta.total} matching records`
                : 'Paginated event records from FactDisruption'}
            </p>
          </div>

          <label className="flex items-center gap-2 text-[13px] font-semibold text-forest-muted">
            Sort by
            <select
              value={sort}
              onChange={(e) => {
                setPage(1);
                setSort(e.target.value);
              }}
              className="rounded-full border border-line bg-ivory px-3 py-1.5 text-[13px] font-semibold text-forest cursor-pointer"
            >
              <option value="date_desc">Newest first</option>
              <option value="date_asc">Oldest first</option>
              <option value="duration_desc">Longest duration</option>
              <option value="duration_asc">Shortest duration</option>
              <option value="location">Location (A–Z)</option>
            </select>
          </label>
        </div>

        {reportsQuery.isLoading ? (
          <ChartSkeleton heightClass="h-48" />
        ) : reportsQuery.isError ? (
          <ErrorState error={reportsQuery.error} onRetry={() => reportsQuery.refetch()} compact />
        ) : reports.length === 0 ? (
          <p className="text-[14px] text-forest-muted py-6 text-center">
            No report records found for the current filters.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[820px] text-[13px]">
                <thead>
                  <tr className="border-b border-line text-forest-muted">
                    <th className="py-2.5 pr-3 font-semibold">Event ID</th>
                    <th className="py-2.5 px-3 font-semibold">Start Date</th>
                    <th className="py-2.5 px-3 font-semibold">Route</th>
                    <th className="py-2.5 px-3 font-semibold">Location</th>
                    <th className="py-2.5 px-3 font-semibold">Category</th>
                    <th className="py-2.5 px-3 font-semibold">Severity</th>
                    <th className="py-2.5 px-3 font-semibold">Status</th>
                    <th className="py-2.5 px-3 font-semibold">Duration</th>
                    <th className="py-2.5 pl-3 font-semibold">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/60 tabular-nums">
                  {reports.map((r) => (
                    <tr key={r.event_id} className="hover:bg-ivory/60">
                      <td className="py-2.5 pr-3 font-semibold text-forest">{r.event_id}</td>
                      <td className="py-2.5 px-3 whitespace-nowrap">{formatDateShort(r.start_date)}</td>
                      <td className="py-2.5 px-3">{r.route_name}</td>
                      <td className="py-2.5 px-3">{r.location_name}</td>
                      <td className="py-2.5 px-3">{r.disruption_type}</td>
                      <td className="py-2.5 px-3">
                        <Pill tone={r.severity === 'High' ? 'danger' : 'ivory'}>{r.severity}</Pill>
                      </td>
                      <td className="py-2.5 px-3">{r.road_status}</td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {formatHoursDecimal(r.duration_hours, 0)}
                      </td>
                      <td className="py-2.5 pl-3">
                        <SyntheticBadge isSynthetic={r.is_synthetic} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {reportsMeta?.totalPages && reportsMeta.totalPages > 1 && (
              <div className="flex items-center justify-between pt-3 border-t border-line/70 text-[13px]">
                <span className="text-forest-muted tabular-nums">
                  Page {reportsMeta.page ?? page} of {reportsMeta.totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="btn-pill btn-cream py-1.5 px-3 text-[12px] disabled:opacity-50"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={page >= reportsMeta.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="btn-pill btn-cream py-1.5 px-3 text-[12px] disabled:opacity-50"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </PageShell>
  );
}
