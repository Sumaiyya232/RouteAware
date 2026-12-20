import { SlidersHorizontal, X } from 'lucide-react';
import type { FiltersData, FilterState } from '../../api/types';

interface FilterBarProps {
  options?: FiltersData;
  filters: FilterState;
  onChange: (key: keyof FilterState, value: string | undefined) => void;
  onClear: () => void;
  activeCount: number;
  showRoute?: boolean;
  showLocation?: boolean;
  showYear?: boolean;
  showMonth?: boolean;
  showSeason?: boolean;
  showDisruptionType?: boolean;
  disabled?: boolean;
}

export function FilterBar({
  options,
  filters,
  onChange,
  onClear,
  activeCount,
  showRoute = true,
  showLocation = true,
  showYear = true,
  showMonth = true,
  showSeason = true,
  showDisruptionType = false,
  disabled = false,
}: FilterBarProps) {
  const pillSelectClass = (selected: boolean) =>
    `rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-all duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
      selected
        ? 'bg-sage border-sage-600 text-forest shadow-xs'
        : 'bg-card border-line text-forest hover:bg-sage-100/60 hover:border-sage'
    }`;

  return (
    <div
      className="flex flex-wrap items-center gap-2.5"
      role="region"
      aria-label="Global data filters"
    >
      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-forest-muted mr-1">
        <SlidersHorizontal className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        Filters
      </span>

      {showRoute && (
        <label className="sr-only" htmlFor="filter-route">
          Filter by route
        </label>
      )}
      {showRoute && (
        <select
          id="filter-route"
          className={pillSelectClass(Boolean(filters.route))}
          value={filters.route ?? ''}
          onChange={(e) => onChange('route', e.target.value || undefined)}
          disabled={disabled || !options}
        >
          <option value="">All routes</option>
          {options?.routes.map((r) => (
            <option key={r.route_id} value={r.route_id}>
              {r.route_name}
            </option>
          ))}
        </select>
      )}

      {showLocation && (
        <>
          <label className="sr-only" htmlFor="filter-location">
            Filter by location
          </label>
          <select
            id="filter-location"
            className={pillSelectClass(Boolean(filters.location))}
            value={filters.location ?? ''}
            onChange={(e) => onChange('location', e.target.value || undefined)}
            disabled={disabled || !options}
          >
            <option value="">All locations</option>
            {options?.locations.map((l) => (
              <option key={l.location_id} value={l.location_id}>
                {l.location_name}
              </option>
            ))}
          </select>
        </>
      )}

      {showYear && (
        <>
          <label className="sr-only" htmlFor="filter-year">
            Filter by year
          </label>
          <select
            id="filter-year"
            className={pillSelectClass(Boolean(filters.year))}
            value={filters.year ?? ''}
            onChange={(e) => onChange('year', e.target.value || undefined)}
            disabled={disabled || !options}
          >
            <option value="">All years</option>
            {options?.years.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>
        </>
      )}

      {showMonth && (
        <>
          <label className="sr-only" htmlFor="filter-month">
            Filter by month
          </label>
          <select
            id="filter-month"
            className={pillSelectClass(Boolean(filters.month))}
            value={filters.month ?? ''}
            onChange={(e) => onChange('month', e.target.value || undefined)}
            disabled={disabled || !options}
          >
            <option value="">All months</option>
            {options?.months.map((m) => (
              <option key={m.month} value={String(m.month)}>
                {m.month_name}
              </option>
            ))}
          </select>
        </>
      )}

      {showSeason && (
        <>
          <label className="sr-only" htmlFor="filter-season">
            Filter by season
          </label>
          <select
            id="filter-season"
            className={pillSelectClass(Boolean(filters.season))}
            value={filters.season ?? ''}
            onChange={(e) => onChange('season', e.target.value || undefined)}
            disabled={disabled || !options}
          >
            <option value="">All seasons</option>
            {options?.seasons.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </>
      )}

      {showDisruptionType && (
        <>
          <label className="sr-only" htmlFor="filter-disruption-type">
            Filter by disruption type
          </label>
          <select
            id="filter-disruption-type"
            className={pillSelectClass(Boolean(filters.disruptionType))}
            value={filters.disruptionType ?? ''}
            onChange={(e) => onChange('disruptionType', e.target.value || undefined)}
            disabled={disabled || !options}
          >
            <option value="">All event types</option>
            {options?.disruptionTypes.map((t) => (
              <option key={t.disruption_type_id} value={t.disruption_type}>
                {t.disruption_type}
              </option>
            ))}
          </select>
        </>
      )}

      {activeCount > 0 && (
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[13px] font-semibold text-forest-muted hover:text-forest underline underline-offset-4 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
          Clear filters ({activeCount})
        </button>
      )}
    </div>
  );
}
