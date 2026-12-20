import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { RouteCard } from '../components/routes/RouteCard';
import { RouteMap } from '../components/routes/RouteMap';
import { RouteCompareTable } from '../components/routes/RouteCompareTable';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';
import { useLocations, useRouteCompare, useRoutes } from '../hooks/useRoutes';

export default function RouteExplorer() {
  const [search, setSearch] = useState('');
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [hoveredRouteId, setHoveredRouteId] = useState<string | null>(null);
  const [flashRouteId, setFlashRouteId] = useState<string | null>(null);
  const flashTimer = useRef<number | undefined>(undefined);
  // Debounce-ish: let typing stay snappy and only query the API with the settled value.
  const deferredSearch = useDeferredValue(search);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(deferredSearch.trim()), 250);
    return () => window.clearTimeout(t);
  }, [deferredSearch]);
  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  const allRoutesQuery = useRoutes({});
  const filteredRoutesQuery = useRoutes({
    search: debouncedSearch || undefined,
    origin: origin || undefined,
    destination: destination || undefined,
  });
  const locationsQuery = useLocations();
  const compareQuery = useRouteCompare(compareIds);

  const allRoutes = useMemo(() => allRoutesQuery.data?.data ?? [], [allRoutesQuery.data]);
  const routes = useMemo(
    () => filteredRoutesQuery.data?.data ?? [],
    [filteredRoutesQuery.data],
  );
  const locations = locationsQuery.data?.data ?? [];

  const origins = useMemo(
    () => [...new Set(allRoutes.map((r) => r.origin_name))].sort(),
    [allRoutes],
  );
  const destinations = useMemo(
    () => [...new Set(allRoutes.map((r) => r.destination_name))].sort(),
    [allRoutes],
  );

  const selectFromMap = (routeId: string) => {
    document
      .getElementById(`route-card-${routeId}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setFlashRouteId(routeId);
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlashRouteId(null), 1900);
  };

  // When the comparison first becomes available, glide down to it.
  const prevCompareCount = useRef(0);
  useEffect(() => {
    if (prevCompareCount.current < 2 && compareIds.length === 2) {
      window.setTimeout(() => {
        document.getElementById('compare-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 350);
    }
    prevCompareCount.current = compareIds.length;
  }, [compareIds.length]);

  const toggleCompare = (routeId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(routeId)) return prev.filter((id) => id !== routeId);
      if (prev.length >= 4) return prev;
      return [...prev, routeId];
    });
  };

  const clearRouteFilters = () => {
    setSearch('');
    setOrigin('');
    setDestination('');
  };

  const hasFilters = Boolean(search.trim() || origin || destination);

  return (
    <PageShell
      greeting="pick a mountain corridor"
      title="Route Explorer"
      subtitle="Browse, map, and compare up to four Gilgit, Hunza, and Karakoram Highway corridors side by side."
      topBarContent={
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search
              className="w-4 h-4 text-forest-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <label htmlFor="route-search" className="sr-only">
              Search routes by name
            </label>
            <input
              id="route-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search routes (e.g. Attabad, Passu)..."
              className="w-full rounded-full border border-line bg-card pl-10 pr-4 py-2 text-[13px] text-forest placeholder:text-forest-muted"
            />
          </div>

          <label htmlFor="origin-filter" className="sr-only">
            Filter by origin
          </label>
          <select
            id="origin-filter"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            className={`rounded-full border px-3.5 py-2 text-[13px] font-semibold cursor-pointer ${
              origin ? 'bg-sage border-sage-600 text-forest' : 'bg-card border-line text-forest'
            }`}
          >
            <option value="">All origins</option>
            {origins.map((o) => (
              <option key={o} value={o}>
                From: {o}
              </option>
            ))}
          </select>

          <label htmlFor="destination-filter" className="sr-only">
            Filter by destination
          </label>
          <select
            id="destination-filter"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            className={`rounded-full border px-3.5 py-2 text-[13px] font-semibold cursor-pointer ${
              destination ? 'bg-sage border-sage-600 text-forest' : 'bg-card border-line text-forest'
            }`}
          >
            <option value="">All destinations</option>
            {destinations.map((d) => (
              <option key={d} value={d}>
                To: {d}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={clearRouteFilters}
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-forest-muted hover:text-forest underline underline-offset-4 cursor-pointer px-2"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              Clear filters
            </button>
          )}
        </div>
      }
    >
      {/* FR-3.5 Interactive Map */}
      <section className="journal-card bg-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-[20px] font-semibold text-forest">
              Northern Corridor Map
            </h2>
            <p className="text-[13px] text-forest-muted">
              Hover a corridor or card to light it up, click a line to jump to its card, and switch map styles top right.
            </p>
          </div>
          {compareIds.length > 0 && (
            <span className="rounded-full bg-sage-100 border border-sage px-3 py-1 text-[12px] font-semibold text-forest">
              {compareIds.length}/4 selected to compare
            </span>
          )}
        </div>
        {locationsQuery.isLoading ? (
          <Skeleton className="h-[400px] w-full" />
        ) : locationsQuery.isError ? (
          <ErrorState error={locationsQuery.error} onRetry={() => locationsQuery.refetch()} compact />
        ) : (
          <RouteMap
            locations={locations}
            routes={routes}
            activeRouteId={hoveredRouteId}
            onRouteHover={setHoveredRouteId}
            onRouteSelect={selectFromMap}
            heightClass="h-[400px]"
          />
        )}
      </section>

      {/* FR-3.2 Route Cards Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-heading text-[22px] font-semibold text-forest">
            Corridors ({filteredRoutesQuery.isSuccess ? routes.length : '—'})
          </h2>
          <p className="text-[13px] text-forest-muted">
            Select 2 to 4 routes using &ldquo;Compare&rdquo; to inspect them side by side.
          </p>
        </div>

        {filteredRoutesQuery.isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="journal-card bg-card p-4 space-y-3">
                <Skeleton className="h-44 w-full" />
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-4 w-52" />
              </div>
            ))}
          </div>
        ) : filteredRoutesQuery.isError ? (
          <ErrorState error={filteredRoutesQuery.error} onRetry={() => filteredRoutesQuery.refetch()} />
        ) : routes.length === 0 ? (
          <EmptyState
            title="No routes match your search"
            description="Try clearing the search box or origin/destination filter pills."
            onClearFilters={clearRouteFilters}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {routes.map((route) => (
              <RouteCard
                key={route.route_id}
                route={route}
                showCompare
                isCompared={compareIds.includes(route.route_id)}
                compareDisabled={compareIds.length >= 4}
                onToggleCompare={toggleCompare}
                isLinked={hoveredRouteId === route.route_id}
                isFlashing={flashRouteId === route.route_id}
                onHoverChange={setHoveredRouteId}
              />
            ))}
          </div>
        )}
      </section>

      {/* FR-3.4 Side-by-side Compare Section */}
      {compareIds.length === 1 && (
        <div className="journal-card bg-ivory p-4 text-[13px] text-forest-muted text-center">
          Select at least one more route (2–4 total) to display the side-by-side comparison table and charts.
        </div>
      )}

      {compareIds.length >= 2 && (
        <section id="compare-section" aria-label="Route comparison" className="scroll-mt-6 animate-fade-up">
          {compareQuery.isLoading ? (
            <Skeleton className="h-80 w-full" />
          ) : compareQuery.isError ? (
            <ErrorState error={compareQuery.error} onRetry={() => compareQuery.refetch()} compact />
          ) : compareQuery.data?.data ? (
            <RouteCompareTable items={compareQuery.data.data} onRemove={toggleCompare} />
          ) : null}
        </section>
      )}
    </PageShell>
  );
}
