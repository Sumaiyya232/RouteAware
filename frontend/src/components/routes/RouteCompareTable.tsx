import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { RouteCompareItem } from '../../api/types';
import {
  formatCm,
  formatDurationHours,
  formatKm,
  formatMm,
  formatTempC,
  formatWindKmh,
} from '../../utils/format';
import {
  AXIS_TICK_STYLE,
  BAR_RADIUS_TOP,
  CHART_COLORS,
  GRID_STYLE,
  TOOLTIP_STYLE,
} from '../charts/chartTheme';
import { SyntheticBadge } from '../ui/SyntheticBadge';

interface RouteCompareTableProps {
  items: RouteCompareItem[];
  onRemove: (routeId: string) => void;
}

export function RouteCompareTable({ items, onRemove }: RouteCompareTableProps) {
  const chartData = items.map((i) => ({
    name: i.route_id,
    routeName: i.route_name,
    distanceKm: i.distance_km,
    durationHrs: i.estimated_duration_hours,
  }));

  return (
    <div className="journal-card bg-card p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-heading text-[20px] font-semibold text-forest">
            Side-by-Side Route Comparison
          </h3>
          <p className="text-[13px] text-forest-muted">
            Comparing {items.length} selected routes across distance, estimated duration, endpoint weather, and disruption counts.
          </p>
        </div>
        <SyntheticBadge label="Disruption counts are synthetic" />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[680px] text-[13px]">
          <thead>
            <tr className="border-b border-line">
              <th className="py-2.5 pr-4 font-semibold text-forest-muted">Metric</th>
              {items.map((item) => (
                <th key={item.route_id} className="py-2.5 px-3 font-semibold text-forest">
                  <div className="flex items-center justify-between gap-2">
                    <span>{item.route_name}</span>
                    <button
                      type="button"
                      onClick={() => onRemove(item.route_id)}
                      className="text-[12px] text-forest-muted hover:text-forest underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line/60 tabular-nums">
            <tr>
              <td className="py-2.5 pr-4 font-semibold text-forest-muted">Distance (km)</td>
              {items.map((i) => (
                <td key={i.route_id} className="py-2.5 px-3 font-semibold text-forest">
                  {formatKm(i.distance_km)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 pr-4 font-semibold text-forest-muted">Estimated duration</td>
              {items.map((i) => (
                <td key={i.route_id} className="py-2.5 px-3 text-forest">
                  {formatDurationHours(i.estimated_duration_hours)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 pr-4 font-semibold text-forest-muted">Endpoint avg temp (°C)</td>
              {items.map((i) => (
                <td key={i.route_id} className="py-2.5 px-3 text-forest">
                  {formatTempC(i.avg_temp_c)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 pr-4 font-semibold text-forest-muted">Total precipitation (mm)</td>
              {items.map((i) => (
                <td key={i.route_id} className="py-2.5 px-3 text-forest">
                  {formatMm(i.total_precipitation_mm)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 pr-4 font-semibold text-forest-muted">Total snowfall (cm)</td>
              {items.map((i) => (
                <td key={i.route_id} className="py-2.5 px-3 text-forest">
                  {formatCm(i.total_snowfall_cm)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 pr-4 font-semibold text-forest-muted">Avg max wind (km/h)</td>
              {items.map((i) => (
                <td key={i.route_id} className="py-2.5 px-3 text-forest">
                  {formatWindKmh(i.avg_wind_max_kmh)}
                </td>
              ))}
            </tr>
            <tr>
              <td className="py-2.5 pr-4 font-semibold text-forest-muted">
                Disruption events (synthetic)
              </td>
              {items.map((i) => (
                <td key={i.route_id} className="py-2.5 px-3 text-forest">
                  {i.total_disruption_reports}{' '}
                  <span className="text-[12px] text-forest-muted">
                    ({i.synthetic_disruption_reports} synthetic)
                  </span>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
        <div className="h-56">
          <p className="text-[13px] font-semibold text-forest mb-2">Distance Comparison (km)</p>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 6, right: 12, bottom: 16, left: 0 }}>
              <CartesianGrid {...GRID_STYLE} />
              <XAxis dataKey="name" tick={AXIS_TICK_STYLE} axisLine={{ stroke: CHART_COLORS.grid }} />
              <YAxis
                tick={AXIS_TICK_STYLE}
                axisLine={false}
                unit=" km"
                width={58}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(val: number) => [formatKm(val), 'Distance']}
              />
              <Bar dataKey="distanceKm" fill={CHART_COLORS.sage} radius={BAR_RADIUS_TOP} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="h-56">
          <p className="text-[13px] font-semibold text-forest mb-2">
            Estimated Duration Comparison (hours)
          </p>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 6, right: 12, bottom: 16, left: 0 }}>
              <CartesianGrid {...GRID_STYLE} />
              <XAxis dataKey="name" tick={AXIS_TICK_STYLE} axisLine={{ stroke: CHART_COLORS.grid }} />
              <YAxis
                tick={AXIS_TICK_STYLE}
                axisLine={false}
                unit=" h"
                width={52}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(val: number) => [formatDurationHours(val), 'Estimated duration']}
              />
              <Bar dataKey="durationHrs" fill={CHART_COLORS.sky} radius={BAR_RADIUS_TOP} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
