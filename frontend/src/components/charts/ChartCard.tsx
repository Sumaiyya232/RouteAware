import { useState, type ReactNode } from 'react';
import { Table2, BarChart2 } from 'lucide-react';

export interface LegendItem {
  label: string;
  color: string;
}

interface ChartCardProps {
  title: string;
  subtitle?: string;
  periodLabel?: string;
  recordCount?: number;
  dataNote?: string;
  legends?: LegendItem[];
  headerRight?: ReactNode;
  badge?: ReactNode;
  tableView?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function ChartCard({
  title,
  subtitle,
  periodLabel,
  recordCount,
  dataNote,
  legends,
  headerRight,
  badge,
  tableView,
  children,
  className = '',
}: ChartCardProps) {
  const [showTable, setShowTable] = useState(false);

  return (
    <section className={`journal-card bg-card p-5 sm:p-6 flex flex-col gap-4 min-w-0 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-heading text-[18px] font-semibold text-forest leading-snug">
              {title}
            </h3>
            {badge}
          </div>
          {subtitle && (
            <p className="text-[13px] text-forest-muted mt-0.5 leading-relaxed">{subtitle}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {headerRight}
          {tableView && (
            <button
              type="button"
              onClick={() => setShowTable((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-ivory hover:bg-cream px-3 py-1.5 text-[12px] font-semibold text-forest cursor-pointer transition-colors"
              aria-pressed={showTable}
            >
              {showTable ? (
                <>
                  <BarChart2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  Chart view
                </>
              ) : (
                <>
                  <Table2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  Data table
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {legends && legends.length > 0 && !showTable && (
        <div className="flex flex-wrap items-center gap-2" aria-label="Chart legend">
          {legends.map((item) => (
            <span
              key={item.label}
              className="inline-flex items-center gap-1.5 rounded-full bg-ivory border border-line px-2.5 py-0.5 text-[12px] font-semibold text-forest"
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              {item.label}
            </span>
          ))}
        </div>
      )}

      <div className="w-full min-w-0">
        {showTable && tableView ? tableView : children}
      </div>

      {(dataNote || periodLabel || recordCount !== undefined) && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-line/70 text-[12px] text-forest-muted">
          <span>{dataNote ?? 'Source: RouteAware warehouse via read-only API'}</span>
          <span className="tabular-nums">
            {[
              periodLabel,
              recordCount !== undefined ? `${recordCount.toLocaleString()} records` : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </div>
      )}
    </section>
  );
}
