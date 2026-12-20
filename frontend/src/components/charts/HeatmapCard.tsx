import { useState } from 'react';
import { formatMonthShort, formatNumber } from '../../utils/format';

export interface HeatmapCell {
  year: number;
  month: number;
  value: number;
}

interface HeatmapCardProps {
  cells: HeatmapCell[];
  unit: string;
  tone: 'sky' | 'danger' | 'lavender';
}

export function HeatmapCard({ cells, unit, tone }: HeatmapCardProps) {
  const [hovered, setHovered] = useState<{ year: number; month: number; value?: number } | null>(null);
  if (cells.length === 0) return null;
  const digits = tone === 'danger' ? 0 : 1;

  const years = [...new Set(cells.map((c) => c.year))].sort((a, b) => a - b);
  const maxVal = Math.max(...cells.map((c) => c.value), 0.001);
  const lookup = new Map<string, number>();
  for (const c of cells) {
    lookup.set(`${c.year}-${c.month}`, c.value);
  }

  const baseColor =
    tone === 'sky'
      ? 'var(--chart-sky)'
      : tone === 'lavender'
        ? 'var(--chart-lavender)'
        : 'var(--danger-soft)';

  return (
    <div className="overflow-x-auto pb-1">
      <table className="w-full table-fixed border-separate border-spacing-1 text-[11px] sm:text-[12px] min-w-[420px]">
        <thead>
          <tr>
            <th className="w-11 text-left text-forest-muted font-semibold pr-1 pb-1">Year</th>
            {Array.from({ length: 12 }).map((_, i) => (
              <th key={i + 1} className="text-center text-forest-muted font-semibold pb-1">
                {formatMonthShort(i + 1)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {years.map((year) => (
            <tr key={year}>
              <td className="font-semibold text-forest pr-1 tabular-nums">{year}</td>
              {Array.from({ length: 12 }).map((_, idx) => {
                const month = idx + 1;
                const val = lookup.get(`${year}-${month}`);
                const ratio = val !== undefined ? Math.min(1, Math.max(0, val / maxVal)) : 0;
                const opacity = val === undefined ? 0 : val === 0 ? 0.1 : 0.2 + ratio * 0.8;
                return (
                  <td key={month} className="p-0">
                    <div
                      onMouseEnter={() => setHovered({ year, month, value: val })}
                      onMouseLeave={() => setHovered(null)}
                      title={
                        val !== undefined
                          ? `${formatMonthShort(month)} ${year}: ${formatNumber(val, tone === 'danger' ? 0 : 1)} ${unit}`
                          : `${formatMonthShort(month)} ${year}: No data`
                      }
                      className="h-8 rounded-lg border border-line/60 flex items-center justify-center font-semibold text-forest tabular-nums transition-transform duration-150 hover:scale-110 hover:border-forest motion-reduce:transition-none motion-reduce:hover:scale-100"
                      style={{
                        backgroundColor: val !== undefined ? baseColor : 'var(--ivory)',
                        opacity: val !== undefined ? opacity : 0.5,
                      }}
                    >
                      <span className="sr-only">
                        {val !== undefined
                          ? `${formatNumber(val, tone === 'danger' ? 0 : 1)} ${unit}`
                          : 'No data'}
                      </span>
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-[12px] text-forest-muted">
        <span className="font-semibold text-forest tabular-nums min-h-[18px]" aria-live="polite">
          {hovered
            ? `${formatMonthShort(hovered.month)} ${hovered.year}: ${
                hovered.value !== undefined ? `${formatNumber(hovered.value, digits)} ${unit}` : 'No data'
              }`
            : 'Hover a square for its value'}
        </span>
        <div className="flex items-center gap-2">
        <span>0 {unit}</span>
        <div className="flex items-center gap-1" aria-hidden="true">
          {[0.15, 0.4, 0.65, 0.95].map((op) => (
            <span
              key={op}
              className="w-4 h-3 rounded border border-line/60"
              style={{ backgroundColor: baseColor, opacity: op }}
            />
          ))}
        </div>
        <span className="tabular-nums">
          {formatNumber(maxVal, digits)} {unit}
        </span>
        </div>
      </div>
    </div>
  );
}
