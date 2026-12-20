import { ArrowRight, Database, FileCode2, Layers, Server, Sparkles } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { SectionHeading } from '../components/ui/SectionHeading';
import { DisclaimerChip } from '../components/ui/DisclaimerChip';
import { ErrorState, Skeleton } from '../components/ui/States';
import { useMeta } from '../hooks/useMeta';
import { DISCLAIMER_FULL, SEASON_DEFINITION } from '../utils/constants';
import { formatNumber, formatPeriodRange } from '../utils/format';

const ETL_STEPS = [
  {
    step: '1. Extract',
    tone: 'bg-sky-100',
    details:
      'fetch_weather_routeaware.py (Open-Meteo Archive), fetch_ors_routes.py (OpenRouteService driving-car), fetch_osm_roads.py (Overpass API), generate_road_disruptions.py (synthetic scenario simulation).',
  },
  {
    step: '2. Clean & Validate',
    tone: 'bg-sage-100',
    details:
      'clean_data.py parses dates/numerics, trims text, validates ranges, checks JSON road geometry, verifies is_synthetic == 1 on synthetic disruptions, and writes staging/cleaned/*.csv.',
  },
  {
    step: '3. Load Warehouse',
    tone: 'bg-blush-100',
    details:
      'load_to_tidb.py (cloud TiDB) and seed_local_mysql.py (local MySQL 8.0) populate 5 dimensions, 2 fact tables, and 1 OSM road reference table inside a star schema.',
  },
  {
    step: '4. Serve & Visualize',
    tone: 'bg-lavender-100',
    details:
      'FastAPI read-only REST API queries MySQL with parameterized SQL and feeds both this React travel-journal site and Power BI Desktop companion dashboards.',
  },
];

const SCHEMA_TABLES = [
  { name: 'FactWeatherDaily', role: 'Fact', tone: 'bg-sky-100', grain: 'date_id + location_id (daily)' },
  { name: 'FactDisruption', role: 'Fact (synthetic)', tone: 'bg-danger-soft-100', grain: 'event_id (simulated events)' },
  { name: 'DimDate', role: 'Dimension', tone: 'bg-ivory', grain: 'date_id (YYYYMMDD, season)' },
  { name: 'DimLocation', role: 'Dimension', tone: 'bg-ivory', grain: 'location_id (lat/lon)' },
  { name: 'DimRoute', role: 'Dimension', tone: 'bg-ivory', grain: 'route_id (distance, est. hrs)' },
  { name: 'DimSource', role: 'Dimension', tone: 'bg-ivory', grain: 'source_id' },
  { name: 'DimDisruptionType', role: 'Dimension', tone: 'bg-ivory', grain: 'disruption_type_id' },
  { name: 'DimRoadSegment', role: 'Reference (unlinked)', tone: 'bg-cream', grain: 'osm_way_id (OSM ways)' },
];

export default function About() {
  const metaQuery = useMeta();
  const meta = metaQuery.data?.data;

  return (
    <PageShell
      greeting="how everything fits together"
      title="About & Methodology"
      subtitle="Objectives, actual data sources, ETL pipeline, warehouse star schema, tech stack, and credits."
    >
      {/* FR-7.1 Project Overview */}
      <section className="journal-card bg-ivory p-6 sm:p-8 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SectionHeading
            kicker="project brief"
            title="What RouteAware Does"
            doodle="leaf"
          />
          <DisclaimerChip />
        </div>
        <p className="text-[15px] text-forest leading-relaxed max-w-3xl">
          RouteAware (Northern Pakistan Route Analytics Data Warehouse) is a university Data Warehousing and Business Intelligence project covering Gilgit, Hunza, and the Karakoram Highway corridor. It unifies historical weather observations, routing distances/estimated durations, and labelled disruption event scenarios inside a read-only analytics web app.
        </p>
        <p className="text-[13px] text-forest-muted leading-relaxed max-w-3xl">{DISCLAIMER_FULL}</p>
        <p className="text-[13px] text-forest-muted">{SEASON_DEFINITION}</p>
      </section>

      {/* FR-7.2 Live Data Sources & Coverage */}
      <section className="space-y-4">
        <SectionHeading
          kicker="transparency first"
          title="Data Sources & Coverage"
          subtitle="Row counts and date ranges pulled directly from GET /api/meta."
          doodle="mountain"
        />

        {metaQuery.isLoading ? (
          <Skeleton className="h-56 w-full" />
        ) : metaQuery.isError ? (
          <ErrorState error={metaQuery.error} onRetry={() => metaQuery.refetch()} compact />
        ) : meta ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="journal-card bg-card p-5 space-y-3">
              <div className="flex items-center gap-2 font-heading font-semibold text-[18px] text-forest">
                <Database className="w-5 h-5 text-sage-600" strokeWidth={1.75} aria-hidden="true" />
                Warehouse Table Counts
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[13px] text-left">
                  <thead>
                    <tr className="border-b border-line text-forest-muted">
                      <th className="py-2 pr-3">Table</th>
                      <th className="py-2 px-3">Role</th>
                      <th className="py-2 pl-3 text-right">Rows</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/60 tabular-nums">
                    {meta.tables.map((t) => (
                      <tr key={t.table_name}>
                        <td className="py-2 pr-3 font-semibold text-forest">{t.table_name}</td>
                        <td className="py-2 px-3 text-forest-muted">{t.role}</td>
                        <td className="py-2 pl-3 text-right font-semibold text-forest">
                          {formatNumber(t.row_count)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="journal-card bg-card p-5 space-y-4">
              <div className="flex items-center gap-2 font-heading font-semibold text-[18px] text-forest">
                <Server className="w-5 h-5 text-sky-600" strokeWidth={1.75} aria-hidden="true" />
                Coverage &amp; Registered Sources
              </div>
              <div className="space-y-2.5 text-[13px]">
                <div className="rounded-[14px] bg-sky-100/70 border border-sky p-3.5">
                  <p className="font-semibold text-forest">Open-Meteo Historical Archive</p>
                  <p className="text-forest-muted mt-0.5 tabular-nums">
                    {formatPeriodRange(meta.weather_period.from, meta.weather_period.to)} ·{' '}
                    {formatNumber(meta.weather_period.total_rows)} daily station rows
                  </p>
                </div>
                <div className="rounded-[14px] bg-danger-soft-100 border border-danger-soft p-3.5">
                  <p className="font-semibold text-forest">Synthetic Road Disruptions (is_synthetic = 1)</p>
                  <p className="text-forest-muted mt-0.5 tabular-nums">
                    {formatPeriodRange(meta.disruptions_period.from, meta.disruptions_period.to)} ·{' '}
                    {formatNumber(meta.disruptions_period.synthetic_rows)} synthetic /{' '}
                    {formatNumber(meta.disruptions_period.verified_rows)} verified
                  </p>
                </div>
                <div className="rounded-[14px] bg-sage-100/70 border border-sage p-3.5">
                  <p className="font-semibold text-forest">OpenRouteService &amp; OpenStreetMap Overpass</p>
                  <p className="text-forest-muted mt-0.5">
                    Static corridor snapshot (driving-car distance, estimated duration, polylines) plus unlinked OSM road segments.
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </section>

      {/* FR-7.3 ETL Process Diagram */}
      <section className="space-y-4">
        <SectionHeading
          kicker="from raw apis to insight"
          title="ETL Pipeline Architecture"
          doodle="plane"
        />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {ETL_STEPS.map((item, idx) => (
            <div key={item.step} className={`journal-card ${item.tone} p-5 flex flex-col gap-2 relative`}>
              <div className="flex items-center justify-between">
                <span className="font-heading font-semibold text-[18px] text-forest">
                  {item.step}
                </span>
                {idx < ETL_STEPS.length - 1 && (
                  <ArrowRight className="w-4 h-4 text-forest-muted hidden lg:block" aria-hidden="true" />
                )}
              </div>
              <p className="text-[13px] text-forest-muted leading-relaxed">{item.details}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FR-7.4 Star Schema Diagram */}
      <section className="space-y-4">
        <SectionHeading
          kicker="dimensional modelling"
          title="Data Warehouse Star Schema"
          subtitle="Two fact tables surrounded by five conformed dimensions plus one unlinked OSM road reference table."
          doodle="mountain"
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {SCHEMA_TABLES.map((tbl) => (
            <div key={tbl.name} className={`journal-card ${tbl.tone} p-4 space-y-1`}>
              <div className="flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-sage-600" strokeWidth={1.75} aria-hidden="true" />
                <span className="font-heading font-semibold text-[16px] text-forest">
                  {tbl.name}
                </span>
              </div>
              <p className="text-[12px] font-semibold text-forest-muted">{tbl.role}</p>
              <p className="text-[12px] text-forest">{tbl.grain}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FR-7.5 Tech Stack, Team & Photo Credits */}
      <section id="credits" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="journal-card bg-card p-6 space-y-3">
          <div className="flex items-center gap-2 font-heading font-semibold text-[18px] text-forest">
            <FileCode2 className="w-5 h-5 text-sage-600" strokeWidth={1.75} aria-hidden="true" />
            Technologies Used
          </div>
          <ul className="space-y-1.5 text-[14px] text-forest-muted">
            <li><strong className="text-forest">Frontend:</strong> React 18, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query, Recharts, Leaflet (OpenStreetMap &amp; OpenTopoMap tiles, no API key), Lucide Icons</li>
            <li><strong className="text-forest">Backend API:</strong> Python, FastAPI, Uvicorn, mysql-connector-python (read-only parameterized SQL)</li>
            <li><strong className="text-forest">Warehouse &amp; BI:</strong> MySQL 8.0 / TiDB Cloud star schema, Power BI Desktop (<code className="px-1 py-0.5 rounded bg-ivory border border-line text-[12px]">project.pbix</code>)</li>
            <li><strong className="text-forest">ETL:</strong> Python, pandas, python-dotenv, Open-Meteo Archive API, OpenRouteService, Overpass API</li>
          </ul>
        </div>

        <div className="journal-card bg-card p-6 space-y-3">
          <div className="flex items-center gap-2 font-heading font-semibold text-[18px] text-forest">
            <Sparkles className="w-5 h-5 text-blush-600" strokeWidth={1.75} aria-hidden="true" />
            Team &amp; Visual Credits
          </div>
          <p className="text-[14px] text-forest-muted leading-relaxed">
            <strong className="text-forest">Project Team:</strong> Add team member names, course title, and university name here when ready.
          </p>
          <p className="text-[13px] text-forest-muted leading-relaxed">
            <strong className="text-forest">Visual Assets:</strong> The six scenic Gilgit, Hunza, Attabad Lake, Passu Cones, and Khunjerab Pass images currently bundled in this prototype are temporary AI-generated travel-journal placeholders tracked in{' '}
            <code className="px-1.5 py-0.5 rounded bg-ivory border border-line text-forest">docs/CREDITS.md</code>. Replace them with your own photographs or CC-licensed Unsplash/Pexels/Wikimedia photos before final submission.
          </p>
        </div>
      </section>
    </PageShell>
  );
}
