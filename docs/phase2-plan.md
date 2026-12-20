# RouteAware — Phase 2 Plan

> [!IMPORTANT]
> This plan is grounded directly in the approved [phase1-inspection.md](file:///C:/Users/Itcomplex/.gemini/antigravity/brain/7df33433-f5f0-4c70-9731-c02b02777b92/phase1-inspection.md) report and follows the *RouteAware Frontend SRD* exactly. **No project code files have been created yet.** Items marked *(Pending student confirmation)* will be locked in once you approve this plan and confirm the questions at the bottom.

---

## 1. Architecture & Runtime Decisions

- **Workspace layout (proposed):** Once you extract `Routeaware-v2-main.zip` and open it as your active workspace, we will add two new, cleanly separated folders **without touching or deleting any existing ETL, raw, or staging files** (Ground Rule 2):
  - `backend/` — new read-only REST API (never modifies warehouse tables)
  - `frontend/` — new React + Vite + TypeScript web app
  - `docs/` — copy of `phase1-inspection.md`, `phase2-plan.md`, and `CREDITS.md`
- **Backend stack (confirmed):** **Python 3.11+ with FastAPI + Uvicorn + `mysql-connector-python` + `python-dotenv` + `certifi`**.
  - *Why FastAPI:* Matches your existing Python ETL (`mysql-connector-python`, `python-dotenv`). SSL CA (`DB_SSL_CA`) is **optional** so **local MySQL** connects cleanly with zero SSL friction, and `certifi.where()` stays available if switching to TiDB Cloud later.
  - *Database target (confirmed):* **Local MySQL** seeded from `staging/cleaned/*.csv` via a **new, additive** script (`backend/scripts/seed_local_mysql.py`) and `sql/routeaware_local_schema.sql` — existing `etl/load_to_tidb.py` is left untouched (Ground Rule 2).
  - *Port:* `8000` (configurable via `API_PORT`), CORS restricted to `FRONTEND_ORIGINS` (default `http://localhost:5173`).
  - *Database safety (BR-1, BR-5):* Strictly read-only `SELECT` queries with `%s` parameterized placeholders, query-parameter validation via FastAPI/Pydantic, server-side pagination, and one consistent JSON envelope (BR-7):
    - Success: `{ "data": ..., "meta": { "filters": {...}, "count": n, "period": { "from": "YYYY-MM-DD", "to": "YYYY-MM-DD" }, "sourceNote": "..." } }`
    - Error: `{ "error": { "code": "...", "message": "..." } }` with proper HTTP status (`400`, `404`, `500`, `503`).
- **Response caching & async state:** Frontend uses **TanStack Query** (`staleTime: 5 min`), cancelling stale requests via `AbortSignal` on filter change, and keeping identical filtered queries cached per session.
- **Data-accuracy adaptations (DA-1 to DA-10):**
  - **Synthetic disruptions (`FactDisruption` — confirmed):** All 250 rows carry `is_synthetic = 1`. Every API response from `/api/conditions/*` and `/api/kpis` returns `synthetic_reports` / `verified_reports` / `source_type`, and every UI card/chart/table on `/road-conditions` and `/dashboard` displays a clear **`Synthetic test data (is_synthetic = 1)`** badge — matching Power BI's split (`Synthetic Disruption Reports = 250`, `Verified Disruption Reports = 0`).
  - **Estimated duration (DA-3):** Always labelled **"Estimated duration"** (never *"travel time"* or *"ETA"*).
  - **Temperature average (DA-7, pending DAX confirmation):** `FactWeatherDaily` stores `temperature_max` and `temperature_min`, not `temperature_avg`. SQL uses `ROUND(AVG((temperature_max + temperature_min) / 2), 2)` — we will swap immediately if your Power BI DAX measure uses a different formula.
  - **Weather vs. Disruptions separation (FR-5.5, DA-4):** Distinct visual sections, distinct colours (`--danger-soft` + cone/barrier icon exclusively for disruption events; blush/sky/lavender/sage exclusively for weather), and explicit disclaimer text. No "closure risk" or "safety" score is ever computed.
  - **Missing `region` column (DA-10):** `DimRoute` has no `region` column, so `/routes` omits the `region` filter pill (FR-3.1 adapted to `search`, `origin`, `destination`).
  - **Route polylines (FR-3.5):** `DimRoute` omits `geometry`, but `staging/cleaned/routes_clean.csv` already has verified OpenRouteService encoded polylines for all 6 routes (`R01`–`R06`). We propose reading those polylines read-only in the backend (`GET /api/routes` / `GET /api/routes/:id`) with an optional toggle to load them into an additive table later — no existing ETL or warehouse table modified.

---

## 2. Pages & Functional Requirement (FR) Coverage

| Route | Page Component | FR IDs Covered | Key Data Endpoints |
| :--- | :--- | :--- | :--- |
| `/` | `Landing.tsx` | FR-1.1, FR-1.2, FR-1.3, FR-1.4, FR-1.5, FR-1.6, FR-1.7, FR-8.1, FR-8.3 | `GET /api/kpis`, `GET /api/routes`, `GET /api/meta` |
| `/dashboard` | `Dashboard.tsx` | FR-2.1, FR-2.2, FR-2.3, FR-2.4, FR-2.5, FR-2.6, FR-2.7, FR-2.8, FR-8.1, FR-8.2, FR-8.3 | `GET /api/filters`, `GET /api/kpis`, `GET /api/routes`, `GET /api/weather/trends`, `GET /api/weather/seasonal`, `GET /api/conditions/summary`, `GET /api/locations` |
| `/routes` | `RouteExplorer.tsx` | FR-3.1 *(no `region` — DA-10)*, FR-3.2, FR-3.4, FR-3.5, FR-8.1, FR-8.2, FR-8.3 | `GET /api/filters`, `GET /api/routes`, `GET /api/routes/compare`, `GET /api/locations` |
| `/routes/:id` | `RouteDetail.tsx` | FR-3.2, FR-3.3, FR-3.5, FR-8.1, FR-8.3 | `GET /api/routes/:id`, `GET /api/locations`, `GET /api/weather/trends`, `GET /api/conditions/summary` |
| `/weather` | `Weather.tsx` | FR-4.1, FR-4.2, FR-4.3, FR-4.4, FR-4.5, FR-4.6, FR-8.1, FR-8.2, FR-8.3 | `GET /api/filters`, `GET /api/weather/trends`, `GET /api/weather/seasonal` |
| `/road-conditions` | `RoadConditions.tsx` | FR-5.1, FR-5.2, FR-5.3, FR-5.4, FR-5.5, FR-5.6, FR-8.1, FR-8.2, FR-8.3 | `GET /api/filters`, `GET /api/conditions/summary`, `GET /api/conditions/reports`, `GET /api/weather/trends` *(side-by-side FR-5.6 only)* |
| `/analytics` | `Analytics.tsx` | FR-6.1, FR-6.2, FR-6.3, PBI-1..PBI-6, FR-8.1, FR-8.3 | Static config `src/config/powerbi.ts` (reads `VITE_PBI_REPORT_URLS`); `GET /api/powerbi/embed-token` only if Option C is later chosen |
| `/about` | `About.tsx` | FR-7.1, FR-7.2, FR-7.3, FR-7.4, FR-7.5, FR-8.1, FR-8.3 | `GET /api/meta` |
| `*` | `NotFound.tsx` | FR-8.1 | None (cute travel-journal 404 with link to `/`) |

> Every page renders the small `--sky-100` disclaimer pill (`DisclaimerChip`): **"Historical data, not live conditions"** (and the full friendly note in the footer).

---

## 3. Wireframe Descriptions (Per Page)

All pages sit inside `PageShell` (except `Landing`, which uses a full-width editorial hero with a slim top nav bar and optional sidebar collapse, max-width `1280px` for content sections):
- **Desktop (≥1280px):** Fixed ivory left `Sidebar` (240px, logo top, Lucide icons + labels, `--sage-100` active pill, footer note). Main cream canvas with `TopBar` (Fraunces page title, Caveat greeting, global `FilterBar`).
- **Tablet (768px) / Mobile (360px):** `Sidebar` collapses into a bottom tab bar or slide-over drawer; KPI grids reflow `4 → 2 → 1`; charts resize responsively; tables scroll horizontally.

### `/` — Landing
1. **Top minimal bar:** Logo, quick links (`Dashboard`, `Routes`, `Weather`, `Road Conditions`, `Power BI`, `About`), disclaimer chip.
2. **Full-width Hero (FR-1.1, FR-1.2):** Scenic Hunza/KKH photograph with soft warm cream gradient overlay; `RouteAware` in Fraunces (56–72px), Caveat accent (*"journeys through the north"*), one-sentence tagline, primary sage pill CTA **"Explore Routes"** (`/routes`) + secondary outline/cream pill **"Open Dashboard"** (`/dashboard`).
3. **Live-from-Data Strip (FR-1.6):** 4 pastel pill KPI badges fetched from `/api/kpis` & `/api/meta` (Total Routes, Locations Covered, Weather Observation Days, Years of Data — zero hardcoded numbers!).
4. **"What is RouteAware" Journal Spread (FR-1.3, FR-1.7):** Two-column cream/ivory card with washi-tape corners, postage-stamp frame decoration (`aria-hidden`), short project intro, and historical-data disclaimer chip.
5. **Four Pastel Feature Cards (FR-1.4):** 2×2 / 4-column grid rotating `sage-100`, `blush-100`, `sky-100`, `lavender-100` — Route Analytics, Weather Patterns, Road Conditions, Power BI Insights — each linking to its page.
6. **"Routes We Cover" Postcard Carousel/Grid (FR-1.5):** 3×2 grid of `RouteCard` postcards fetched from `GET /api/routes` (scenic photo, route name, origin `···>` destination dotted path, distance km & estimated duration chips, "View details").
7. **Footer (FR-1.7):** University course/team credits, historical-data disclaimer, photo credits link to `/about#credits`.

### `/dashboard` — Dashboard
1. **TopBar + Global FilterBar (FR-2.1, FR-8.2):** Pill filters for `Route`, `Location`, `Year`, `Month`, `Season` + "Clear filters" link, synced to URL query string.
2. **KPI Card Grid (FR-2.2):** Rotating pastel cards (`sage-100`, `blush-100`, `sky-100`, `lavender-100`) — Total Routes, Avg Route Distance (km), Avg Estimated Duration (hrs), Avg Temperature (°C), Total / Avg Precipitation (mm), Total Snowfall (cm) + Snowfall Days, Disruption Reports (with synthetic badge). Every card shows unit, icon badge, and 1-line source/record note.
3. **Row 1 (2 columns):**
   - Left (`FR-2.3`): `BarChartCard` — Horizontal rounded bars comparing **Distance (km)** and toggleable **Estimated Duration (hrs)** per route.
   - Right (`FR-2.7`): Compact **Route Map Preview** card (Leaflet CARTO Positron with 7 pins + polylines) with "Open Route Explorer →" link.
4. **Row 2 (1 wide or 2 aligned cards, FR-2.4):** **Monthly Weather Trend** — stacked/aligned charts (or clean dual-axis toggle) for Average Temperature (°C, blush smooth line) and Precipitation (mm, sky rounded bars), showing period & record count (`FR-2.8`).
5. **Row 3 (2 columns):**
   - Left (`FR-2.5`): **Seasonal Analysis** (`Winter`, `Spring`, `Summer`, `Autumn`) with metric toggle (Avg Temp °C / Precip mm / Snowfall cm / Wind km/h) and stated season definition.
   - Right (`FR-2.6`): **Road-Condition Reports Summary** (by month + by location toggle), styled in `--danger-soft` with cone icon and prominent *"Synthetic test data"* pill.

### `/routes` — Route Explorer
1. **TopBar + Route FilterBar (FR-3.1):** Search input pill (matches route name/origin/destination), `Origin` pill dropdown, `Destination` pill dropdown, "Clear filters". *(Note: `region` filter omitted — not in schema, DA-10.)*
2. **Interactive Map Section (FR-3.5):** Full-width rounded card containing `RouteMap` (Leaflet + CARTO Positron pastel tiles, cute rounded pins for `RA01`–`RA07`, road-following polylines from `routes_clean.csv` — or dashed `"schematic"` fallback if geometry missing), clickable popups linking to `/routes/:id`.
3. **Route Card Grid (FR-3.2):** 3-column grid of `RouteCard`s with scenic photo, name, `origin ···> destination`, distance (km), **"Estimated duration"** (hrs/min), **"Compare"** checkbox pill (max 4 routes), and "View details" link.
4. **Floating / Sticky Compare Tray + Drawer/Panel (FR-3.4):** When 2–4 routes are selected, displays `RouteCompareTable` + side-by-side rounded bar chart comparing distance, estimated duration, endpoint avg weather, and disruption counts (clearly flagged synthetic).

### `/routes/:id` — Route Detail
1. **Breadcrumb + Hero Photo Banner (FR-3.3):** Back to `/routes`, route title in Fraunces, Caveat kicker, rounded hero photo with soft cream overlay, washi-tape accent.
2. **Key Facts Strip:** Origin, Destination, Distance (km), **Estimated duration** (hrs & min), Routing profile (`driving-car`).
3. **Route-Scoped Map:** Zoomed `RouteMap` highlighting just this route and its 2 endpoint pins.
4. **Endpoint Weather Summary:** KPI cards + monthly temp/precip trend filtered to the route's origin & destination locations (with location toggle).
5. **Road-Condition Reports for Route:** Summary chart + paginated report rows for `route_id` (visually separated in `--danger-soft` with *"Synthetic test data"* banner).

### `/weather` — Weather Analytics
1. **TopBar + FilterBar (FR-4.1):** `Route`, `Location`, `Year`, `Month`, `Season` pills synced to URL.
2. **Weather Metric KPI Strip (FR-4.6):** Cute pastel weather icons paired with text labels + exact units for Avg Max Temp (°C), Avg Min Temp (°C), Avg Mean Temp (°C), Total/Avg Precipitation (mm), Total Snowfall (cm) + Snowfall Days, Avg/Max Wind Speed (km/h).
3. **Temperature Trends (FR-4.2):** `LineChartCard` with monthly/yearly granularity toggle showing Avg Temp (blush solid line) plus Min/Max band or lines.
4. **Precipitation Analysis (FR-4.3):** 2-column row: Monthly Precipitation rounded bars (`sky`) + **Month × Year Heatmap** (`HeatmapCard`, 2021–2025).
5. **Snowfall & Wind Analysis (FR-4.4):** Both columns **are populated in the dataset** (`0` NULLs!): Snowfall by month/location (`lavender`) and Max Wind Speed trend/by-location (`sage`). Note explicitly shows zero-day counts for snowfall (e.g., *"Snowfall recorded on 2,293 of 12,782 station-days"*).
6. **Location Comparison (FR-4.5):** Monthly & seasonal comparison charts across selected locations.

### `/road-conditions` — Road Conditions
1. **TopBar + Prominent Separation & Synthetic Notice (FR-5.5):** Clear callout banner stating *"Road-condition reports are recorded separately from weather observations. Weather is never counted or treated as a closure."* **PLUS** an explicit amber/soft-rose disclosure badge if keeping synthetic data: *"Source: Synthetic test data (is_synthetic = 1, 250 simulated events) — not real documented closures."*
2. **FilterBar:** `Route`, `Location`, `Year`, `Month`, `Season`, `Disruption Type` + URL sync.
3. **KPI Strip (FR-5.1):** Total Reports, Locations Affected, Most Affected Month, Average Duration (hrs), Verified vs. Synthetic count.
4. **Charts Row 1 (FR-5.2):** Reports by Location (horizontal bar, `--danger-soft` + cone icon) & Reports by Month/Season (bar or heatmap toggle).
5. **Charts Row 2 (FR-5.3, FR-5.4):** Breakdown by `disruption_type`, `severity` (`Low`/`Medium`/`High`), and `road_status` (`Open`/`Delayed`/`Partially Open`/`Closed`) + Historical trend over years (2021–2025).
6. **Optional Side-by-Side Weather vs. Reports Toggle (FR-5.6):** Visually distinct two-panel comparison for the same date range (never combined on one series, no derived "closure risk" score).
7. **Sortable, Paginated Reports Table (FR-5.3):** Columns: Event ID, Date (start–end), Route, Location, Type, Severity badge, Road Status badge, Duration (hrs), Source (`Synthetic`), Description. Horizontal scroll on mobile.

### `/analytics` — Power BI Analytics
1. **TopBar:** Fraunces title *"Power BI Analytics"*, Caveat kicker *"companion dashboards"*, disclaimer chip.
2. **Report Switcher Pills (FR-6.1):** 4 pill tabs matching the actual pages discovered in `project.pbix`:
   1. *Route Overview*
   2. *Weather Analysis*
   3. *Road Disruption Analysis* *(with note that PBIX separates Verified vs. Synthetic)*
   4. *Integrated Route & Weather Insights*
3. **Main Rounded Card Frame (FR-6.2, FR-6.3, PBI-4, PBI-5):** Responsive `16:9` `PowerBIEmbedCard` with title, 1-line description, *"Open full screen"* button, *"Open in Power BI"* link, loading shimmer, or friendly **Option D fallback** (snapshot image slot + *"Open `project.pbix` locally in Power BI Desktop"* instructions when no embed URL is configured in `VITE_PBI_REPORT_URLS`).
4. **KPI & Filter Consistency Inventory (PBI-6):** Clean expandable/card list summarizing the KPIs, visuals, and slicers inside the selected Power BI page (taken straight from our Phase 1 PBIX inspection) so names/definitions stay aligned across the website and Power BI.

### `/about` — About / Methodology
1. **Project Overview & Disclaimer (FR-7.1):** Goals, scope, out-of-scope list, historical-data disclaimer.
2. **Data Sources Table (FR-7.2):** Real sources from the repo (`Open-Meteo Historical Archive`, `OpenRouteService driving-car`, `OpenStreetMap Overpass API`, `Synthetic Road Disruptions generator`) with exact coverage dates, row counts, and links fetched live from `GET /api/meta`. Also notes archived/unloaded exploratory datasets (`NASA GLC`, `Pamir Times sitemaps`).
3. **ETL Process Diagram (FR-7.3):** Visual step flowchart (Extract → Clean/Validate → Full Reload into TiDB) naming the real scripts in `etl/`.
4. **Star Schema Diagram (FR-7.4):** Clean styled SVG/HTML diagram showing the 8 real tables (`DimDate`, `DimLocation`, `DimRoute`, `DimSource`, `DimDisruptionType`, `DimRoadSegment`, `FactWeatherDaily`, `FactDisruption`) and their relationships.
5. **Tech Stack, Team Credits & Photo Credits (FR-7.5, `#credits`):** Stack cards, team/course/university block *(placeholder tokens until you send names)*, and `CREDITS.md` photographer + license attributions.

### `*` — 404 Not Found
- Cute postcard illustration, Fraunces *"Off the beaten path"*, Caveat *"we couldn't find that page"*, sage pill button back to `/`.

---

## 4. Shared Component List

| Group | Components | Purpose |
| :--- | :--- | :--- |
| `components/layout/` | `Sidebar`, `TopBar`, `PageShell`, `Footer`, `MobileNav` | Responsive travel-journal shell, active pill nav, bottom bar on mobile |
| `components/ui/` | `Card`, `KpiCard`, `Pill`, `FilterBar`, `SectionHeading`, `Skeleton`, `EmptyState`, `ErrorState`, `DisclaimerChip`, `SyntheticBadge`, `DataNote`, `WeatherIcon`, `JournalDecoration` | Reusable design-system primitives using CSS custom properties exclusively (zero raw hex in components) |
| `components/charts/` | `chartTheme.ts`, `ChartCard`, `LineChartCard`, `BarChartCard`, `HeatmapCard`, `SeasonalChart`, `DataTableToggle` | One central Recharts theme enforcing series colours, rounded bars, 2px strokes, dashed gridlines, pill legends, white rounded tooltips, axis units, and accessible data-table toggle (NFR-2) |
| `components/routes/` | `RouteCard`, `RouteCompareTable`, `RouteCompareDrawer`, `RouteMap` | Postcard route UI, 2–4 route comparison, Leaflet + CARTO Positron map with decoded ORS polylines |
| `components/conditions/` | `DisruptionTable`, `SeparationNotice`, `SideBySideComparison` | Sortable paginated table, FR-5.5 separation banner, FR-5.6 side-by-side view |
| `components/powerbi/` | `PowerBIEmbedCard`, `PowerBIFallback`, `ReportInventoryCard` | Config-driven embed card (`VITE_PBI_REPORT_URLS`), fullscreen toggle, Option D fallback, PBIX measure inventory |
| `api/` | `client.ts`, `filters.ts`, `kpis.ts`, `routes.ts`, `weather.ts`, `conditions.ts`, `meta.ts` | Single HTTP wrapper reading `VITE_API_BASE_URL`, abort signals, typed responses (BR-2, BR-3) |
| `hooks/` | `useFilters.ts`, `useKpis.ts`, `useRoutes.ts`, `useRouteDetail.ts`, `useRouteCompare.ts`, `useLocations.ts`, `useWeatherTrends.ts`, `useWeatherSeasonal.ts`, `useConditionsSummary.ts`, `useConditionsReports.ts`, `useMeta.ts` | TanStack Query hooks + URL search-param synchronization (FR-8.2) |
| `utils/` | `format.ts`, `constants.ts`, `polyline.ts` | Single formatter module (`km`, `hrs`/`min`, `°C`, `mm`, `cm`, `km/h`, `"Mar 2023"`), ORS polyline decoder |
| `config/` | `powerbi.ts` | Parses `VITE_PBI_REPORT_URLS` JSON / per-page env vars (PBI-2) |
| `styles/` | `tokens.css`, `globals.css` | All SRD CSS custom properties, Google Fonts (`Fraunces`, `Nunito`, `Caveat`), `tabular-nums`, paper-grain texture, reduced-motion rules |

---

## 5. Endpoint Mapping Table (All New Read-Only Endpoints + Parameterized SQL)

> All existing endpoints: **None** (no backend existed in `Routeaware-v2-main.zip`). Every endpoint below will be built fresh in `backend/app/routers/` using `%s` parameterized SQL, Pydantic validation, and `{ data, meta }` JSON responses.

*(Common filter builder: optional `route`, `location`, `year`, `month`, `season` validated against allowed formats/enums. When `route` is supplied for weather queries, we filter locations via subquery `l.location_name IN (SELECT origin_name FROM DimRoute WHERE route_id = %s UNION SELECT destination_name FROM DimRoute WHERE route_id = %s)` to avoid row multiplication!)*

### 1. `GET /api/filters` — **To Build**
- **Params:** none
- **SQL:**
  ```sql
  SELECT route_id, route_name, origin_name, destination_name FROM DimRoute ORDER BY route_id;
  SELECT location_id, location_name, latitude, longitude FROM DimLocation ORDER BY location_id;
  SELECT DISTINCT year FROM DimDate ORDER BY year;
  SELECT DISTINCT month, month_name FROM DimDate ORDER BY month;
  SELECT DISTINCT season FROM DimDate ORDER BY FIELD(season, 'Winter', 'Spring', 'Summer', 'Autumn');
  SELECT disruption_type_id, disruption_type FROM DimDisruptionType ORDER BY disruption_type;
  ```

### 2. `GET /api/kpis` — **To Build**
- **Params:** `route`, `location`, `year`, `month`, `season`
- **SQL (3 clean scalar/aggregate queries, zero cross-join inflation):**
  ```sql
  -- Route KPIs (filtered by route / location if provided)
  SELECT COUNT(*) AS total_routes,
         ROUND(AVG(distance_km), 2) AS avg_distance_km,
         MAX(distance_km) AS longest_route_km,
         ROUND(AVG(estimated_duration_hours), 2) AS avg_estimated_duration_hours
  FROM DimRoute r
  WHERE 1=1 /* + parameterized route/location clauses */;

  -- Weather KPIs
  SELECT COUNT(*) AS total_weather_observations,
         ROUND(AVG(w.temperature_max), 2) AS avg_temp_max_c,
         ROUND(AVG(w.temperature_min), 2) AS avg_temp_min_c,
         ROUND(AVG((w.temperature_max + w.temperature_min) / 2), 2) AS avg_temp_c,
         ROUND(SUM(w.precipitation_mm), 2) AS total_precipitation_mm,
         ROUND(AVG(w.precipitation_mm), 2) AS avg_precipitation_mm,
         ROUND(SUM(w.snowfall_cm), 2) AS total_snowfall_cm,
         SUM(CASE WHEN w.snowfall_cm > 0 THEN 1 ELSE 0 END) AS snowfall_days,
         ROUND(AVG(w.wind_speed_max_kmh), 2) AS avg_wind_max_kmh,
         MAX(w.wind_speed_max_kmh) AS peak_wind_max_kmh,
         MIN(d.full_date) AS period_from,
         MAX(d.full_date) AS period_to
  FROM FactWeatherDaily w
  JOIN DimDate d ON w.date_id = d.date_id
  JOIN DimLocation l ON w.location_id = l.location_id
  WHERE 1=1 /* + parameterized filters */;

  -- Disruption KPIs (explicitly split synthetic vs verified)
  SELECT COUNT(*) AS total_disruption_reports,
         SUM(CASE WHEN f.is_synthetic = 1 THEN 1 ELSE 0 END) AS synthetic_reports,
         SUM(CASE WHEN f.is_synthetic = 0 THEN 1 ELSE 0 END) AS verified_reports,
         COUNT(DISTINCT f.location_id) AS locations_affected,
         ROUND(AVG(f.duration_hours), 2) AS avg_disruption_duration_hours
  FROM FactDisruption f
  JOIN DimDate d ON f.start_date_id = d.date_id
  WHERE 1=1 /* + parameterized filters */;
  ```

### 3. `GET /api/routes` — **To Build**
- **Params:** `search`, `origin`, `destination`
- **SQL:**
  ```sql
  SELECT r.route_id, r.route_name, r.origin_name, r.destination_name,
         r.distance_km, r.estimated_duration_hours, r.routing_profile,
         lo.location_id AS origin_id, lo.latitude AS origin_lat, lo.longitude AS origin_lon,
         ld.location_id AS destination_id, ld.latitude AS destination_lat, ld.longitude AS destination_lon
  FROM DimRoute r
  LEFT JOIN DimLocation lo ON lo.location_name = r.origin_name
  LEFT JOIN DimLocation ld ON ld.location_name = r.destination_name
  WHERE (%s IS NULL OR r.route_name LIKE %s OR r.origin_name LIKE %s OR r.destination_name LIKE %s)
    AND (%s IS NULL OR r.origin_name = %s)
    AND (%s IS NULL OR r.destination_name = %s)
  ORDER BY r.route_id;
  ```
- *Enhancement:* Attach `encoded_polyline` from `staging/cleaned/routes_clean.csv` keyed by `route_id` (cached on backend startup, read-only).

### 4. `GET /api/routes/:id` — **To Build**
- **Params:** path `id` (`R01`–`R06`)
- **SQL:** Same route query restricted by `WHERE r.route_id = %s` (`404` if not found), plus endpoint weather summary from `FactWeatherDaily` (`l.location_name IN (origin_name, destination_name)`) and disruption summary from `FactDisruption` (`WHERE route_id = %s`).

### 5. `GET /api/routes/compare` — **To Build**
- **Params:** `ids` (comma-separated, 2–4 validated `route_id`s, e.g., `ids=R01,R02,R06`)
- **SQL:** Parameterized `IN (%s, %s, ...)` against `DimRoute`, joined with pre-aggregated subqueries for endpoint weather averages and `FactDisruption` counts (`is_synthetic` flagged).

### 6. `GET /api/locations` — **To Build**
- **Params:** optional `route`
- **SQL:**
  ```sql
  SELECT l.location_id, l.location_name, l.latitude, l.longitude,
         (SELECT COUNT(*) FROM FactWeatherDaily w WHERE w.location_id = l.location_id) AS weather_days,
         (SELECT COUNT(*) FROM FactDisruption f WHERE f.location_id = l.location_id) AS disruption_reports
  FROM DimLocation l
  WHERE (%s IS NULL OR l.location_name IN (
      SELECT origin_name FROM DimRoute WHERE route_id = %s
      UNION SELECT destination_name FROM DimRoute WHERE route_id = %s
  ))
  ORDER BY l.location_id;
  ```

### 7. `GET /api/weather/trends` — **To Build**
- **Params:** `route`, `location`, `year`, `month`, `season`, `granularity` (`month` | `year`, default `month`)
- **SQL (`month` granularity; `year` omits month columns):**
  ```sql
  SELECT d.year, d.month, d.month_name,
         COUNT(*) AS record_count,
         ROUND(AVG((w.temperature_max + w.temperature_min) / 2), 2) AS avg_temp_c,
         ROUND(AVG(w.temperature_max), 2) AS avg_temp_max_c,
         ROUND(AVG(w.temperature_min), 2) AS avg_temp_min_c,
         ROUND(SUM(w.precipitation_mm), 2) AS total_precipitation_mm,
         ROUND(AVG(w.precipitation_mm), 2) AS avg_precipitation_mm,
         ROUND(SUM(w.snowfall_cm), 2) AS total_snowfall_cm,
         SUM(CASE WHEN w.snowfall_cm > 0 THEN 1 ELSE 0 END) AS snowfall_days,
         ROUND(AVG(w.wind_speed_max_kmh), 2) AS avg_wind_max_kmh,
         MAX(w.wind_speed_max_kmh) AS peak_wind_max_kmh
  FROM FactWeatherDaily w
  JOIN DimDate d ON w.date_id = d.date_id
  JOIN DimLocation l ON w.location_id = l.location_id
  WHERE 1=1 /* + parameterized filters */
  GROUP BY d.year, d.month, d.month_name
  ORDER BY d.year, d.month;
  ```
- Also supports optional `groupBy=location` (for FR-4.5 cross-location comparison chart).

### 8. `GET /api/weather/seasonal` — **To Build**
- **Params:** `route`, `location`, `year`, optional `groupBy=location`
- **SQL:**
  ```sql
  SELECT d.season,
         COUNT(*) AS record_count,
         ROUND(AVG((w.temperature_max + w.temperature_min) / 2), 2) AS avg_temp_c,
         ROUND(AVG(w.temperature_max), 2) AS avg_temp_max_c,
         ROUND(AVG(w.temperature_min), 2) AS avg_temp_min_c,
         ROUND(SUM(w.precipitation_mm), 2) AS total_precipitation_mm,
         ROUND(AVG(w.precipitation_mm), 2) AS avg_precipitation_mm,
         ROUND(SUM(w.snowfall_cm), 2) AS total_snowfall_cm,
         SUM(CASE WHEN w.snowfall_cm > 0 THEN 1 ELSE 0 END) AS snowfall_days,
         ROUND(AVG(w.wind_speed_max_kmh), 2) AS avg_wind_max_kmh
  FROM FactWeatherDaily w
  JOIN DimDate d ON w.date_id = d.date_id
  JOIN DimLocation l ON w.location_id = l.location_id
  WHERE 1=1 /* + parameterized filters */
  GROUP BY d.season
  ORDER BY FIELD(d.season, 'Winter', 'Spring', 'Summer', 'Autumn');
  ```

### 9. `GET /api/conditions/summary` — **To Build**
- **Params:** `route`, `location`, `year`, `month`, `season`, `disruptionType`
- **SQL (multiple small grouped queries returning exact counts + `is_synthetic` flag):**
  ```sql
  -- Totals + synthetic split
  SELECT COUNT(*) AS total_reports,
         SUM(CASE WHEN f.is_synthetic = 1 THEN 1 ELSE 0 END) AS synthetic_reports,
         SUM(CASE WHEN f.is_synthetic = 0 THEN 1 ELSE 0 END) AS verified_reports,
         COUNT(DISTINCT f.location_id) AS locations_affected,
         ROUND(AVG(f.duration_hours), 2) AS avg_duration_hours
  FROM FactDisruption f
  JOIN DimDate d ON f.start_date_id = d.date_id
  WHERE 1=1 /* + filters */;

  -- By location, by month, by season, by year, by disruption_type, by severity, by road_status
  SELECT l.location_id, l.location_name, COUNT(*) AS report_count,
         ROUND(AVG(f.duration_hours), 2) AS avg_duration_hours
  FROM FactDisruption f
  JOIN DimLocation l ON f.location_id = l.location_id
  JOIN DimDate d ON f.start_date_id = d.date_id
  WHERE 1=1 /* + filters */
  GROUP BY l.location_id, l.location_name
  ORDER BY report_count DESC;
  ```
  *(Same pattern grouped by `(d.month, d.month_name)`, `d.season`, `d.year`, `dt.disruption_type`, `f.severity`, and `f.road_status`.)*

### 10. `GET /api/conditions/reports` — **To Build**
- **Params:** `route`, `location`, `year`, `month`, `season`, `disruptionType`, `page` (default `1`), `pageSize` (default `15`, max `100`), `sort` (allowlisted map: `date_desc`, `date_asc`, `duration_desc`, `duration_asc`, `severity`, `location`)
- **SQL:**
  ```sql
  SELECT f.event_id, f.route_id, r.route_name,
         f.location_id, l.location_name,
         ds.full_date AS start_date, de.full_date AS end_date,
         dt.disruption_type, f.severity, f.road_status,
         f.duration_hours, f.description,
         f.is_synthetic, f.generation_method,
         s.source_name, s.source_type
  FROM FactDisruption f
  JOIN DimRoute r ON f.route_id = r.route_id
  JOIN DimLocation l ON f.location_id = l.location_id
  JOIN DimDate ds ON f.start_date_id = ds.date_id
  LEFT JOIN DimDate de ON f.end_date_id = de.date_id
  JOIN DimDisruptionType dt ON f.disruption_type_id = dt.disruption_type_id
  JOIN DimSource s ON f.source_id = s.source_id
  WHERE 1=1 /* + parameterized filters */
  ORDER BY /* allowlisted ORDER BY clause */
  LIMIT %s OFFSET %s;
  ```

### 11. `GET /api/meta` — **To Build**
- **Params:** none
- **SQL:** Exact row counts from `DimDate`, `DimLocation`, `DimRoute`, `DimSource`, `DimDisruptionType`, `DimRoadSegment`, `FactWeatherDaily`, `FactDisruption`, plus `MIN/MAX(full_date)` for weather & disruptions, `DimSource` rows, and `is_synthetic` summary.

### 12. `GET /api/powerbi/embed-token` — **Not Built Unless Option C Selected**
- Only implemented if you choose Azure Power BI Embedded (Option C) in Phase 5.

---

## 6. Chosen Power BI Option (Phase 5 — Confirmed)

**Confirmed approach: Option D (Fallback) built behind Option A/B env-var wiring (`VITE_PBI_REPORT_URLS`).**
- `frontend/src/config/powerbi.ts` reads `VITE_PBI_REPORT_URLS` (a JSON mapping of the 4 report tabs to their Power BI embed URLs) — **zero hardcoded links or secrets** (PBI-2, PBI-3).
- Until you provide published links (Option A *"Publish to web"* or Option B *"Secure embed"*), each tab renders the friendly **Option D fallback** card with instructions to open `project.pbix` in Power BI Desktop (plus any PNG page snapshots you export and drop into `frontend/src/assets/powerbi/`).
- The moment you add a published URL to `frontend/.env`, the responsive `16:9` iframe activates automatically with zero code edits.

---

## 7. New Dependencies & Justifications

### Backend (`backend/requirements.txt`)
| Package | Reason |
| :--- | :--- |
| `fastapi` | Lightweight, typed REST framework with built-in query-parameter validation & OpenAPI docs |
| `uvicorn[standard]` | ASGI server to run FastAPI locally and in production |
| `mysql-connector-python` | Already used by your ETL (`load_to_tidb.py`) for TiDB/MySQL connections |
| `python-dotenv` | Already used by your ETL to read `backend/.env` without hardcoding secrets |
| `certifi` | Provides cross-platform CA bundle so TiDB TLS works on **Windows** (fixes hardcoded `/etc/ssl/cert.pem`) |

### Frontend (`frontend/package.json`)
| Package | Reason |
| :--- | :--- |
| `react`, `react-dom` (18+) | UI framework (SRD default) |
| `vite`, `@vitejs/plugin-react`, `typescript` | Fast dev server, build tool, and typed API contracts (SRD default) |
| `react-router-dom` | Routing for all 7 pages + `/routes/:id` + 404 |
| `tailwindcss` + `@tailwindcss/vite` (or PostCSS) | Maps all SRD design tokens directly into theme utilities |
| `recharts` | Themeable rounded bars, smooth lines, heatmaps/grids, custom pill legends & tooltips |
| `leaflet`, `react-leaflet`, `@types/leaflet` | Free interactive map with CARTO Positron pastel tiles (no API key) |
| `lucide-react` | Simple 1.75px line UI icons (SRD design system) |
| `@tanstack/react-query` | Session caching, abort on filter change, loading/error states (BR-2 / data handling) |

*(No bloated UI kit, no `powerbi-client-react` unless you pick Option C, and no DB driver in frontend code!)*

---

## 8. Verification Plan (When We Reach Phases 3–6)

- **Phase 3 (UI):** Build design tokens, layout shell, all 7 pages + 404 wired to the real API layer (no mock data; shows clean *"Backend not connected"* state when API is down). Capture/verify desktop (`1280px+`) and mobile (`360px`, `768px`) views.
- **Phase 4 (Backend Integration):** Implement all 11 read-only FastAPI endpoints with TiDB/MySQL pooling, verify CORS, cross-check every KPI & chart value against a direct SQL query, and verify URL-synced filters + error/empty states.
- **Phase 5 (Power BI):** Wire Option A/B/D into `/analytics` via `VITE_PBI_REPORT_URLS`.
- **Phase 6 (QA & Polish):** Run the 14-item SRD Acceptance Checklist (p. 14), confirm zero console errors, WCAG AA contrast, zero hardcoded numbers/secrets, and update `README.md`.

---

## Locked-In Decisions & Ready Check for Phase 3

- **Backend:** Python FastAPI (`backend/`, port `8000`) — **Confirmed**
- **Disruptions:** Show all 250 `FactDisruption` rows with clear `Synthetic test data (is_synthetic = 1)` badge — **Confirmed**
- **Database:** Local MySQL seeded from `staging/cleaned/*.csv` (via new additive `sql/routeaware_local_schema.sql` + `backend/scripts/seed_local_mysql.py`) — **Confirmed**
- **Power BI:** Option D fallback now, pre-wired for Option A/B via `VITE_PBI_REPORT_URLS` — **Confirmed**

### Remaining Items Before Starting Phase 3

1. **Workspace approval:** Confirm if we should extract `Routeaware-v2-main.zip` + `project.pbix` into `C:\Users\Itcomplex\.gemini\antigravity\scratch\routeaware` and build there (or if you will open your own folder as the active workspace).
2. **Optional inputs (can be sent during Phase 3):** Team member names / course / university for `/about`, own Gilgit/Hunza/KKH photos (or approve licensed stock photos with `CREDITS.md`), and Power BI DAX formulas if you want to double-check `Average Temperature`.
3. Click **Proceed** / approve this Phase 2 plan to start **Phase 3: Build the UI**!
