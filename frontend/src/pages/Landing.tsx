import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CloudSun,
  Compass,
  Construction,
  MapPin,
  Mountain,
} from 'lucide-react';
import { HERO_IMAGE } from '../assets/images';
import { DisclaimerChip } from '../components/ui/DisclaimerChip';
import { SectionHeading } from '../components/ui/SectionHeading';
import { ErrorState, KpiSkeleton, Skeleton } from '../components/ui/States';
import { RouteCard } from '../components/routes/RouteCard';
import { Footer } from '../components/layout/Footer';
import { useKpis } from '../hooks/useKpis';
import { useRoutes } from '../hooks/useRoutes';
import { useMeta } from '../hooks/useMeta';
import { formatNumber } from '../utils/format';

const FEATURES = [
  {
    to: '/routes',
    title: 'Route Analytics',
    description: 'Explore six Gilgit, Hunza & KKH corridors with distances, estimated durations, and an interactive route map.',
    tone: 'bg-sage-100',
    iconBg: 'bg-card border-sage',
    icon: Compass,
  },
  {
    to: '/weather',
    title: 'Weather Patterns',
    description: 'Historical daily temperature, precipitation, snowfall, and wind speed trends across mountain stations.',
    tone: 'bg-sky-100',
    iconBg: 'bg-card border-sky',
    icon: CloudSun,
  },
  {
    to: '/road-conditions',
    title: 'Road Conditions',
    description: 'Accessibility and disruption event logs stored separately from weather, with transparent source badges.',
    tone: 'bg-blush-100',
    iconBg: 'bg-card border-blush',
    icon: Construction,
  },
  {
    to: '/analytics',
    title: 'Power BI Insights',
    description: 'Companion academic BI dashboards and KPI definitions aligned directly with our star-schema warehouse.',
    tone: 'bg-lavender-100',
    iconBg: 'bg-card border-lavender',
    icon: BarChart3,
  },
];

export default function Landing() {
  const kpisQuery = useKpis({});
  const routesQuery = useRoutes({});
  const metaQuery = useMeta();

  const kpis = kpisQuery.data?.data;
  const routes = routesQuery.data?.data ?? [];
  const meta = metaQuery.data?.data;

  const locationTableCount = meta?.tables.find(
    (t) => t.table_name.toLowerCase() === 'dimlocation',
  )?.row_count;

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      {/* Slim editorial top navigation (solid cream to prevent compositing flicker over hero image) */}
      <header className="sticky top-0 z-30 bg-cream border-b border-line">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <span
              className="w-8 h-8 rounded-full bg-sage-100 border border-sage flex items-center justify-center text-forest"
              aria-hidden="true"
            >
              <Mountain className="w-4 h-4" strokeWidth={1.75} />
            </span>
            <span className="font-heading font-semibold text-[20px] text-forest">RouteAware</span>
          </Link>

          <nav className="hidden md:flex items-center gap-5 text-[14px] font-semibold text-forest-muted" aria-label="Landing navigation">
            <Link to="/dashboard" className="hover:text-forest transition-colors">Dashboard</Link>
            <Link to="/routes" className="hover:text-forest transition-colors">Routes</Link>
            <Link to="/weather" className="hover:text-forest transition-colors">Weather</Link>
            <Link to="/road-conditions" className="hover:text-forest transition-colors">Road Conditions</Link>
            <Link to="/analytics" className="hover:text-forest transition-colors">Power BI</Link>
            <Link to="/about" className="hover:text-forest transition-colors">About</Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <DisclaimerChip className="hidden sm:inline-flex" />
            <Link to="/dashboard" className="btn-pill btn-sage text-[13px] py-2 px-4">
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* FR-1.1 & FR-1.2 Full-width scenic hero */}
        <section className="relative overflow-hidden border-b border-line">
          <div className="absolute inset-0">
            <img
              src={HERO_IMAGE.src}
              alt={HERO_IMAGE.alt}
              className="w-full h-full object-cover"
              style={{ objectPosition: HERO_IMAGE.objectPosition }}
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(95deg, var(--cream-overlay-strong) 0%, var(--cream-overlay) 42%, transparent 78%)',
              }}
              aria-hidden="true"
            />
          </div>

          <div className="relative max-w-[1280px] mx-auto px-5 sm:px-8 py-20 sm:py-28 lg:py-32">
            <div className="max-w-2xl space-y-5">
              <p className="font-accent text-[28px] sm:text-[34px] text-forest-muted leading-none">
                journeys through the north
              </p>
              <h1 className="font-heading text-[52px] sm:text-[64px] lg:text-[72px] font-bold text-forest leading-[1.03]">
                RouteAware
              </h1>
              <p className="text-[17px] sm:text-[18px] text-forest leading-relaxed max-w-xl">
                A historical route, weather, and road-condition analytics journal exploring Gilgit, Hunza, and the Karakoram Highway.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link to="/routes" className="btn-pill btn-sage text-[15px] py-3 px-6">
                  Explore Routes
                  <ArrowRight className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                </Link>
                <Link to="/dashboard" className="btn-pill btn-cream text-[15px] py-3 px-6">
                  Open Dashboard
                </Link>
              </div>
              <div className="pt-2 sm:hidden">
                <DisclaimerChip />
              </div>
            </div>
          </div>
        </section>

        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 sm:py-16 space-y-16">
          {/* FR-1.6 Live-from-data strip */}
          <section aria-label="Dataset summary metrics" className="space-y-4">
            <SectionHeading
              kicker="straight from the warehouse"
              title="Snapshot at a glance"
              doodle="leaf"
            />
            {kpisQuery.isLoading ? (
              <KpiSkeleton count={4} />
            ) : kpisQuery.isError ? (
              <ErrorState error={kpisQuery.error} onRetry={() => kpisQuery.refetch()} compact />
            ) : kpis ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="journal-card bg-sage-100 p-5">
                  <p className="text-[13px] font-semibold text-forest-muted">Total routes</p>
                  <p className="font-heading text-[32px] font-semibold text-forest tabular-nums mt-1">
                    {formatNumber(kpis.routes.total_routes)}
                  </p>
                  <p className="text-[12px] text-forest-muted mt-1">from DimRoute</p>
                </div>
                <div className="journal-card bg-blush-100 p-5">
                  <p className="text-[13px] font-semibold text-forest-muted">Locations covered</p>
                  <p className="font-heading text-[32px] font-semibold text-forest tabular-nums mt-1">
                    {locationTableCount !== undefined ? formatNumber(locationTableCount) : '—'}
                  </p>
                  <p className="text-[12px] text-forest-muted mt-1">from DimLocation</p>
                </div>
                <div className="journal-card bg-sky-100 p-5">
                  <p className="text-[13px] font-semibold text-forest-muted">Weather observations</p>
                  <p className="font-heading text-[32px] font-semibold text-forest tabular-nums mt-1">
                    {formatNumber(kpis.weather.total_weather_observations)}
                  </p>
                  <p className="text-[12px] text-forest-muted mt-1">daily records (Open-Meteo)</p>
                </div>
                <div className="journal-card bg-lavender-100 p-5">
                  <p className="text-[13px] font-semibold text-forest-muted">Years of weather data</p>
                  <p className="font-heading text-[32px] font-semibold text-forest tabular-nums mt-1">
                    {formatNumber(kpis.years_of_weather_data)}
                  </p>
                  <p className="text-[12px] text-forest-muted mt-1">
                    {kpis.weather.period_from && kpis.weather.period_to
                      ? `${kpis.weather.period_from.slice(0, 4)}–${kpis.weather.period_to.slice(0, 4)}`
                      : 'from FactWeatherDaily'}
                  </p>
                </div>
              </div>
            ) : null}
          </section>

          {/* FR-1.3 "What is RouteAware" journal spread */}
          <section className="relative">
            <div className="washi-tape -top-2.5 left-10 -rotate-3" aria-hidden="true" />
            <div className="washi-tape washi-tape-sage -top-2.5 right-10 rotate-2" aria-hidden="true" />
            <div className="journal-card bg-ivory p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-5 gap-8 items-center">
              <div className="lg:col-span-3 space-y-4">
                <p className="font-accent text-[24px] text-forest-muted leading-none">
                  our travel notes
                </p>
                <h2 className="font-heading text-[26px] sm:text-[30px] font-semibold text-forest">
                  What is RouteAware?
                </h2>
                <p className="text-[15px] text-forest leading-relaxed">
                  RouteAware is a university Data Warehousing &amp; Business Intelligence project focused on Northern Pakistan. It brings together OpenRouteService highway corridors, five years of Open-Meteo daily weather observations, and labelled road-condition event scenarios inside one calm, readable analytics journal.
                </p>
                <p className="text-[14px] text-forest-muted leading-relaxed">
                  Every number on screen traces directly to a read-only REST API backed by the project’s MySQL star-schema warehouse — never hardcoded figures, and never presented as live travel advice.
                </p>
                <div className="pt-1">
                  <DisclaimerChip />
                </div>
              </div>

              <div className="lg:col-span-2">
                <div className="stamp-frame rotate-1">
                  <div className="rounded-[12px] bg-cream p-5 space-y-3">
                    <div className="flex items-center justify-between text-[12px] font-semibold text-forest-muted">
                      <span>CORRIDOR SCOPE</span>
                      <MapPin className="w-4 h-4 text-blush-600" strokeWidth={1.75} aria-hidden="true" />
                    </div>
                    <p className="font-heading text-[20px] font-semibold text-forest">
                      Gilgit · Hunza · KKH
                    </p>
                    <p className="text-[13px] text-forest-muted leading-relaxed">
                      From Jaglot and Gilgit through Aliabad, Karimabad, Attabad Lake, and Passu up to Khunjerab Pass.
                    </p>
                    <div className="border-t border-dotted border-sage pt-3 flex items-center justify-between text-[12px] text-forest-muted">
                      <span>Historical archive</span>
                      <Link to="/about" className="font-semibold text-forest underline underline-offset-2">
                        Read methodology
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* FR-1.4 Four pastel feature cards */}
          <section className="space-y-5">
            <SectionHeading
              kicker="explore the journal"
              title="Four lenses on Northern corridors"
              doodle="plane"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <Link
                    key={feat.to}
                    to={feat.to}
                    className={`journal-card journal-card-hover ${feat.tone} p-5 flex flex-col gap-3`}
                  >
                    <span
                      className={`w-11 h-11 rounded-full border ${feat.iconBg} flex items-center justify-center text-forest`}
                      aria-hidden="true"
                    >
                      <Icon className="w-5 h-5" strokeWidth={1.75} />
                    </span>
                    <h3 className="font-heading text-[18px] font-semibold text-forest">
                      {feat.title}
                    </h3>
                    <p className="text-[13px] text-forest-muted leading-relaxed flex-1">
                      {feat.description}
                    </p>
                    <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-forest pt-1">
                      Open
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* FR-1.5 Routes we cover — loaded from API */}
          <section className="space-y-5">
            <SectionHeading
              kicker="our favourite views"
              title="Routes we cover"
              subtitle="Postcard corridors loaded dynamically from DimRoute via the RouteAware API."
              doodle="mountain"
              action={
                <Link to="/routes" className="btn-pill btn-cream text-[13px] py-2 px-4">
                  Explore all routes
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              }
            />

            {routesQuery.isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="journal-card bg-card p-4 space-y-3">
                    <Skeleton className="h-44 w-full" />
                    <Skeleton className="h-5 w-44" />
                    <Skeleton className="h-4 w-56" />
                  </div>
                ))}
              </div>
            ) : routesQuery.isError ? (
              <ErrorState error={routesQuery.error} onRetry={() => routesQuery.refetch()} compact />
            ) : routes.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {routes.map((route) => (
                  <RouteCard key={route.route_id} route={route} />
                ))}
              </div>
            ) : null}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
