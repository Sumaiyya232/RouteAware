import { CloudOff, Compass, RefreshCw, Unplug } from 'lucide-react';
import { ApiClientError } from '../../api/client';

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton-shimmer ${className}`} aria-hidden="true" />;
}

export function KpiSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Loading metrics">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="journal-card bg-card p-5 space-y-3">
          <Skeleton className="w-10 h-10 rounded-full" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-3 w-full" />
        </div>
      ))}
    </div>
  );
}

export function ChartSkeleton({ heightClass = 'h-72' }: { heightClass?: string }) {
  return (
    <div className="journal-card bg-card p-5 space-y-4" aria-label="Loading chart">
      <div className="space-y-2">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-3.5 w-72 max-w-full" />
      </div>
      <Skeleton className={`w-full ${heightClass}`} />
    </div>
  );
}

interface EmptyStateProps {
  title?: string;
  description?: string;
  activeFilterSummary?: string;
  onClearFilters?: () => void;
}

export function EmptyState({
  title = 'No records for this selection',
  description = 'Try widening your filters to view more historical observations.',
  activeFilterSummary,
  onClearFilters,
}: EmptyStateProps) {
  return (
    <div className="journal-card bg-ivory p-8 text-center flex flex-col items-center gap-3">
      <div
        className="w-14 h-14 rounded-full bg-cream border border-line flex items-center justify-center text-sage-600"
        aria-hidden="true"
      >
        <Compass className="w-7 h-7" strokeWidth={1.6} />
      </div>
      <h3 className="font-heading text-[20px] font-semibold text-forest">{title}</h3>
      <p className="text-[14px] text-forest-muted max-w-md">{description}</p>
      {activeFilterSummary && (
        <p className="text-[12px] text-forest-muted bg-cream border border-line rounded-full px-3 py-1">
          Active filters: {activeFilterSummary}
        </p>
      )}
      {onClearFilters && (
        <button type="button" onClick={onClearFilters} className="btn-pill btn-sage mt-1">
          Clear filters
        </button>
      )}
    </div>
  );
}

interface ErrorStateProps {
  error: unknown;
  onRetry?: () => void;
  compact?: boolean;
}

export function ErrorState({ error, onRetry, compact = false }: ErrorStateProps) {
  const isNetwork = error instanceof ApiClientError && error.isNetworkError;
  const message =
    error instanceof Error
      ? error.message
      : 'Something went wrong while fetching data from the RouteAware API.';

  const Icon = isNetwork ? Unplug : CloudOff;

  return (
    <div
      role="alert"
      className={`journal-card ${isNetwork ? 'bg-ivory' : 'bg-danger-soft-100 border-danger-soft'} ${
        compact ? 'p-5' : 'p-7'
      } flex flex-col sm:flex-row items-start sm:items-center gap-4`}
    >
      <div
        className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 border ${
          isNetwork ? 'bg-cream border-line text-forest-muted' : 'bg-card border-danger-soft text-forest'
        }`}
        aria-hidden="true"
      >
        <Icon className="w-5 h-5" strokeWidth={1.75} />
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="font-heading text-[18px] font-semibold text-forest">
          {isNetwork ? 'Backend API not connected yet' : 'Unable to load this data'}
        </h3>
        <p className="text-[13px] text-forest-muted mt-1 leading-relaxed">{message}</p>
        {isNetwork && (
          <p className="text-[12px] text-forest-muted mt-1.5">
            No mock or placeholder numbers are shown here. Once the FastAPI server is running in Phase 4, live warehouse records will appear automatically.
          </p>
        )}
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-pill btn-cream shrink-0">
          <RefreshCw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
}
