# RouteAware — Phase 1 Inspection Report

> [!IMPORTANT]
> **No project files were created, modified, or deleted.** All inspection was performed read-only against the uploaded archives:
> - `Routeaware-v2-main.zip` (repo snapshot)
> - `project.pbix` (Power BI report)
> - *RouteAware Frontend SRD (for Antigravity)* (15-page PDF)
>
> **Environment note:** There is currently no active workspace folder opened in Antigravity, and this report is written to the conversation artifacts directory so zero project files are altered before your approval.

---

## 1. Folder Structure (`Routeaware-v2-main.zip`)

```text
Routeaware-v2-main/
├── .gitignore                 # Ignores .env, .env.* (allows .env.example), .DS_Store, __pycache__, *.py[cod]
├── README.md                  # Single line only: "# RouteAware V2"
├── docs/                      # Empty (.gitkeep only — no SRD or documentation committed)
├── etl/                       # Python data-collection, validation, synthetic generation & TiDB loader scripts + CSV inputs
│   ├── locations.csv          # Active 7 locations (RA01–RA07) with lat/lon
│   ├── routes_routeaware.csv  # Active 6 routes (R01–R06)
│   ├── routes.csv             # Legacy v1 routes (R1–R4 referencing L1/L2/L6/L7/L8)
│   ├── fetch_weather_routeaware.py
│   ├── fetch_ors_routes.py
│   ├── fetch_osm_roads.py
│   ├── generate_road_disruptions.py
│   ├── clean_data.py
│   ├── load_to_tidb.py
│   ├── test_tidb_connection.py
│   ├── check_route_snap_points.py
│   ├── validate_ors_routes.py
│   ├── profile_data.py
│   ├── fetch_weather.py       # Legacy v1 weather script
│   ├── explore_nasa.py        # Exploratory script for NASA GLC landslide data
│   ├── pamirtimes_sitemap.py  # Exploratory scraper for Pamir Times article URLs
│   └── pt_year_check.py       # Helper counting Pamir Times candidate URLs by year
├── raw/                       # Unprocessed API responses and raw datasets
│   ├── incidents/             # nasa_glc.csv (8.48 MB, unused by loader)
│   ├── news/pamirtimes/       # sitemap_index.xml + post-sitemap*.xml (13 files, unused by loader)
│   ├── openrouteservice/      # R01.json – R06.json (active ORS driving-car responses)
│   ├── osm/                   # roads_raw.json (9.97 MB Overpass API output)
│   ├── road_disruptions/      # synthetic_road_disruptions.csv (56.8 KB, 250 synthetic rows)
│   ├── weather/               # L1.json – L8.json (legacy v1 weather responses, unused by loader)
│   └── weather_routeaware/    # RA01.json – RA07.json (active Open-Meteo archive responses)
├── sql/                       # Empty (.gitkeep only — NO CREATE TABLE, view, or procedure scripts!)
└── staging/                   # Intermediate and cleaned CSV files
    ├── cleaned/               # Active inputs read by load_to_tidb.py:
    │   ├── weather_clean.csv      (1.23 MB)
    │   ├── osm_roads_clean.csv    (2.59 MB)
    │   ├── routes_clean.csv       (18.6 KB)
    │   └── disruptions_clean.csv  (54.5 KB)
    ├── ors_routes.csv
    ├── osm_roads.csv
    ├── pamirtimes_all_urls.csv    (1.67 MB, exploratory)
    ├── pamirtimes_candidates.csv  (47.5 KB, 356 candidate rows, exploratory)
    ├── weather_daily.csv          (802 KB, legacy v1 L1–L8, 14,609 data rows)
    └── weather_routeaware_daily.csv
```

---

## 2. Frontend

**Does not exist.** There is no `frontend/`, `src/`, `package.json`, HTML/CSS/JS, or framework configuration anywhere in `Routeaware-v2-main.zip`. Per the SRD (p. 12), the default stack applies once approved in Phase 2 (React 18+ / Vite / TypeScript, React Router, Tailwind CSS, Recharts, Leaflet via `react-leaflet`, Lucide React, TanStack Query).

---

## 3. Backend

**Does not exist in the uploaded archive.** There is no Express, Flask, FastAPI, Django, or PHP code, no entry file, no dependency manifest (`requirements.txt` / `package.json`), and no server port defined anywhere in `Routeaware-v2-main.zip`.

---

## 4. API Endpoints

**None exist yet.** Because no backend API exists in the archive, every endpoint in the SRD target contract (pp. 9–10) is currently **Missing**:

| Capability | SRD Suggested Endpoint | Status | Notes / Proposed Real-Schema Source |
| :--- | :--- | :--- | :--- |
| Filter options | `GET /api/filters` | Missing | `DimRoute`, `DimLocation`, `DimDate` (`year`, `month`, `month_name`, `season`), `DimDisruptionType` |
| Headline KPIs | `GET /api/kpis` | Missing | Aggregates from `DimRoute`, `FactWeatherDaily`, `FactDisruption` joined to `DimDate`/`DimLocation` |
| Route list | `GET /api/routes` | Missing | `DimRoute` (filterable by search, `origin_name`, `destination_name`) |
| Route detail | `GET /api/routes/:id` | Missing | `DimRoute` + weather & disruption summaries for endpoints (`origin_name`/`destination_name` — note `DimRoute` lacks `origin_id`/`destination_id` FK!) |
| Route comparison | `GET /api/routes/compare?ids=...` | Missing | `DimRoute` + linked endpoint weather/disruption aggregates |
| Locations with coordinates | `GET /api/locations` | Missing | `DimLocation` (`location_id`, `location_name`, `latitude`, `longitude`) |
| Weather time series | `GET /api/weather/trends` | Missing | `FactWeatherDaily` JOIN `DimDate`, `DimLocation` (grouped by month or year) |
| Weather by season | `GET /api/weather/seasonal` | Missing | `FactWeatherDaily` JOIN `DimDate` (`season`), `DimLocation` |
| Road-condition summary | `GET /api/conditions/summary` | Missing | `FactDisruption` JOIN `DimDate`, `DimLocation`, `DimDisruptionType`, `DimSource` (**must expose `is_synthetic`!**) |
| Road-condition reports list | `GET /api/conditions/reports` | Missing | Paginated `FactDisruption` JOIN `DimRoute`, `DimLocation`, `DimDate` (start/end), `DimDisruptionType`, `DimSource` |
| Data coverage & metadata | `GET /api/meta` | Missing | Row counts, min/max dates per table, source names & `is_synthetic` disclosure |
| Power BI embed token | `GET /api/powerbi/embed-token` | Missing | Only needed if you choose **Option C** (Power BI Embedded) |

---

## 5. Database Connection

- **Where configured:** `Routeaware-v2-main/etl/load_to_tidb.py` and `Routeaware-v2-main/etl/test_tidb_connection.py` load environment variables from `.env` via `python-dotenv` (`load_dotenv()`).
- **Database engine:** **TiDB** (MySQL-compatible cloud database), NOT a local MySQL instance.
- **Environment variables read:**
  - `TIDB_HOST`
  - `TIDB_PORT`
  - `TIDB_USER`
  - `TIDB_PASSWORD`
  - `TIDB_DATABASE`
  - (Also `ORS_API_KEY` in `etl/fetch_ors_routes.py`.)
- **Driver used:** `mysql-connector-python` (`import mysql.connector`).
- **SSL configuration:** Hardcoded `ssl_ca="/etc/ssl/cert.pem"` (and `ssl_verify_cert=True` in `test_tidb_connection.py`). **Note for Windows:** `/etc/ssl/cert.pem` is a macOS/Linux path and will fail on Windows unless made configurable via env var (e.g., `TIDB_SSL_CA` or `certifi.where()`).
- **Hardcoded secrets check:** **None found.** All `.py` files read credentials and API keys from `os.getenv(...)`. (`.gitignore` properly excludes `.env` and `.env.*` while allowing `!.env.example`.) No `.env` file is present in the zip.

---

## 6. Warehouse Schema (Inferred from `etl/load_to_tidb.py` & `project.pbix` `DiagramLayout`)

> [!WARNING]
> **`sql/` contains only `.gitkeep`.** No DDL (`CREATE TABLE`), SQL views, indexes, foreign key constraints, or stored procedures exist in the archive. The table names, columns, and relationships below are derived from `etl/load_to_tidb.py` and the Power BI `DiagramLayout` (where every table is prefixed with database/schema name `routeaware`). **Exact MySQL/TiDB column types, PK/FK constraints, views, and stored procedures must be verified against the live TiDB database or an exported SQL dump.**

### Tables, Columns, Keys & Grain

| Table | Type | Columns Inserted by `load_to_tidb.py` | Key / Grain |
| :--- | :--- | :--- | :--- |
| `DimDate` | Dimension | `date_id`, `full_date`, `day`, `month`, `month_name`, `quarter`, `year`, `season` | `date_id` (`YYYYMMDD` int); 1 row per calendar date. Season rule: Winter (12, 1, 2), Spring (3, 4, 5), Summer (6, 7, 8), Autumn (9, 10, 11). |
| `DimLocation` | Dimension | `location_id`, `location_name`, `latitude`, `longitude` | `location_id` (`RA01`–`RA07`); 1 row per point location. |
| `DimRoute` | Dimension | `route_id`, `route_name`, `origin_name`, `destination_name`, `distance_km`, `estimated_duration_hours`, `routing_profile` | `route_id` (`R01`–`R06`); 1 row per route. **Stores `origin_name`/`destination_name` strings instead of `origin_id`/`destination_id` FKs, and omits `geometry`.** |
| `DimSource` | Dimension | `source_id` (auto-inc / DB-assigned), `source_name`, `source_type` | `source_id`; 1 row per data source. |
| `DimDisruptionType` | Dimension | `disruption_type_id` (auto-inc / DB-assigned), `disruption_type` | `disruption_type_id`; 1 row per category. |
| `DimRoadSegment` | Reference / Dim | `osm_way_id`, `road_name`, `road_reference`, `highway_type`, `surface`, `smoothness`, `access`, `motor_vehicle`, `bridge`, `tunnel`, `maxspeed`, `lanes`, `geometry`, `coordinate_count`, `source`, `collection_date` | `osm_way_id`; 1 row per OSM road way. **Unlinked** (no FK to `DimRoute` or `DimLocation`). |
| `FactWeatherDaily` | Fact | `date_id`, `location_id`, `source_id`, `temperature_max`, `temperature_min`, `precipitation_mm`, `snowfall_cm`, `wind_speed_max_kmh` | 1 row per `(date_id, location_id)` per day. Note: **no `temperature_avg` column stored**; `avg` must be derived from `(max + min) / 2` or confirmed against Power BI DAX. |
| `FactDisruption` | Fact | `event_id`, `route_id`, `location_id`, `start_date_id`, `end_date_id`, `disruption_type_id`, `source_id`, `severity`, `road_status`, `duration_hours`, `description`, `is_synthetic`, `generation_method` | `event_id` (`SYN0001`–`SYN0250`); 1 row per simulated disruption event. |

### Star Schema Diagram (Inferred from Loader & PBIX)

```mermaid
erDiagram
    DimDate ||--o{ FactWeatherDaily : "date_id"
    DimLocation ||--o{ FactWeatherDaily : "location_id"
    DimSource ||--o{ FactWeatherDaily : "source_id"

    DimRoute ||--o{ FactDisruption : "route_id"
    DimLocation ||--o{ FactDisruption : "location_id"
    DimDate ||--o{ FactDisruption : "start_date_id"
    DimDate ||--o{ FactDisruption : "end_date_id"
    DimDisruptionType ||--o{ FactDisruption : "disruption_type_id"
    DimSource ||--o{ FactDisruption : "source_id"

    DimRoadSegment {
        bigint osm_way_id PK
        string highway_type
        json geometry
    }
```

- **SQL views & stored procedures:** None in repo; live TiDB database not inspected yet.

---

## 7. Data Coverage (Profiled from `staging/cleaned/*.csv` & `etl/locations.csv`)

### Row Counts per Table (Expected in TiDB from Current Staging CSVs)

| Table | Row Count | Date Coverage | Source |
| :--- | ---: | :--- | :--- |
| `DimDate` | 1,826 | `2021-01-01` to `2025-12-31` | Derived from weather + disruption start/end dates |
| `DimLocation` | 7 | Static | `etl/locations.csv` |
| `DimRoute` | 6 | Collected `2026-12-12` (static snapshot) | OpenRouteService (`driving-car`) |
| `DimSource` | 2 | Static | `Open-Meteo Historical Archive`, `Synthetic` |
| `DimDisruptionType` | 6 | Static | Unique values from `disruptions_clean.csv` |
| `FactWeatherDaily` | 12,782 | `2021-01-01` to `2025-12-31` (1,826 days × 7 locations) | Open-Meteo Historical Archive |
| `FactDisruption` | 250 | `2021-01-06` to `2025-12-17` | **Synthetic Python random simulation (`is_synthetic = 1`)** |
| `DimRoadSegment` | 2,646 | Collected `2026-12-12` (static snapshot) | OpenStreetMap Overpass API |

### Locations (`etl/locations.csv`)

| ID | Location | Latitude | Longitude | Snowfall > 0 Days | Total Snowfall (cm) |
| :--- | :--- | ---: | ---: | ---: | ---: |
| `RA01` | Gilgit | 35.9202 | 74.3080 | 21 / 1,826 | 38.71 |
| `RA02` | Jaglot | 35.7000 | 74.6167 | 74 / 1,826 | 179.76 |
| `RA03` | Aliabad | 36.3082 | 74.6195 | 284 / 1,826 | 393.26 |
| `RA04` | Karimabad | 36.3264 | 74.6643 | 332 / 1,826 | 509.74 |
| `RA05` | Attabad Lake | 36.3460 | 74.8486 | 540 / 1,826 | 2,764.51 |
| `RA06` | Passu | 36.4604 | 74.8946 | 370 / 1,826 | 1,372.07 |
| `RA07` | Khunjerab Pass | 36.8504 | 75.4284 | 672 / 1,826 | 999.18 |

### Routes (`staging/cleaned/routes_clean.csv`)

| ID | Route Name | Origin → Dest | Distance (km) | Estimated Duration (hrs / min) | Snap Radius (m) | Profile |
| :--- | :--- | :--- | ---: | ---: | ---: | :--- |
| `R01` | Gilgit to Jaglot | `RA01` → `RA02` | 53.153 | 0.64 hrs (38.62 min) | 350 / 1000 | `driving-car` |
| `R02` | Gilgit to Aliabad | `RA01` → `RA03` | 93.498 | 1.16 hrs (69.37 min) | 350 / 350 | `driving-car` |
| `R03` | Aliabad to Karimabad | `RA03` → `RA04` | 6.275 | 0.11 hrs (6.53 min) | 350 / 350 | `driving-car` |
| `R04` | Karimabad to Attabad Lake | `RA04` → `RA05` | 30.917 | 0.42 hrs (25.24 min) | 350 / 1800 | `driving-car` |
| `R05` | Attabad Lake to Passu | `RA05` → `RA06` | 18.439 | 0.26 hrs (15.41 min) | 1800 / 350 | `driving-car` |
| `R06` | Passu to Khunjerab Pass | `RA06` → `RA07` | 123.758 | 1.61 hrs (96.63 min) | 350 / 350 | `driving-car` |

### NULL & Sparsity Findings

- **`FactWeatherDaily`:** **0 NULLs** across all 5 numeric measures (`12,782` rows complete).
  - `temperature_max`: min `-25.90 °C`, max `43.10 °C`, avg `10.02 °C` (`31` zeros)
  - `temperature_min`: min `-36.30 °C`, max `29.70 °C`, avg `1.76 °C` (`43` zeros)
  - `precipitation_mm`: min `0.00 mm`, max `81.50 mm`, avg `3.37 mm` (**6,012 / 12,782 zeros = 47.0%**)
  - `snowfall_cm`: min `0.00 cm`, max `43.82 cm`, avg `0.49 cm` (**10,489 / 12,782 zeros = 82.1%**) — present at all 7 locations, heavily concentrated at higher altitudes
  - `wind_speed_max_kmh`: min `0.80 km/h`, max `19.10 km/h`, avg `5.23 km/h` (**0 zeros, 0 NULLs — fully populated**)
- **`FactDisruption` (250 synthetic rows):**
  - `is_synthetic = 1` on **250 / 250** rows (`generation_method = "Python random simulation"`).
  - By `disruption_type`: Heavy Rainfall (`55`), Landslide (`51`), Flooding (`40`), Rockfall (`39`), Road Maintenance (`35`), Snowfall (`30`).
  - By `severity`: Medium (`107`), Low (`97`), High (`46`).
  - By `road_status`: Delayed (`105`), Partially Open (`73`), Open (`49`), Closed (`23`).
  - By `route_id`: R01 (`53`), R02 (`38`), R03 (`35`), R04 (`43`), R05 (`37`), R06 (`44`).
  - By `location_id`: RA01 (`46`), RA02 (`27`), RA03 (`39`), RA04 (`34`), RA05 (`43`), RA06 (`37`), RA07 (`24`).
  - By year: 2021 (`39`), 2022 (`57`), 2023 (`47`), 2024 (`49`), 2025 (`58`).
- **`DimRoadSegment` (2,646 OSM ways):** Heavy NULLs on descriptive tags: `road_name` (`2,146` null), `road_reference` (`2,419`), `surface` (`2,303`), `smoothness` (`2,615`), `access` (`2,624`), `motor_vehicle` (`2,626`), `bridge` (`2,430`), `tunnel` (`2,623`), `maxspeed` (`2,545`), `lanes` (`2,525`). `highway_type` (`residential: 1438`, `unclassified: 328`, `trunk: 236`, `tertiary: 195`, `track: 177`, `secondary: 155`, `service: 87`, `primary: 19`) and `geometry` have **0 NULLs**.

---

## 8. ETL Pipeline

### Active Scripts & Load Order

1. **Extract** (caches raw files locally; skips re-download if raw file already exists → **static snapshot** unless raw files are deleted and scripts are re-run manually):
   - `etl/fetch_weather_routeaware.py` — Open-Meteo Archive API (`2021-01-01` to `2025-12-31`, `Asia/Karachi`) for `etl/locations.csv` → `raw/weather_routeaware/RA01..RA07.json` → `staging/weather_routeaware_daily.csv`.
   - `etl/fetch_ors_routes.py` — OpenRouteService `driving-car` API (`ORS_API_KEY` from `.env`) for `etl/routes_routeaware.csv` → `raw/openrouteservice/R01..R06.json` → `staging/ors_routes.csv`.
   - `etl/fetch_osm_roads.py` — Overpass API bounding box `(35.60, 74.20, 36.95, 75.55)` → `raw/osm/roads_raw.json` → `staging/osm_roads.csv`.
   - `etl/generate_road_disruptions.py` — Generates 250 **synthetic** events (`random.seed(42)`) across `2021-01-01` to `2025-12-31` → `raw/road_disruptions/synthetic_road_disruptions.csv`.
2. **Validate & Clean:**
   - `etl/clean_data.py` — Trims whitespace, parses dates/numerics, runs `assert` checks (including `assert (disruptions["is_synthetic"] == 1).all()`), checks OSM JSON validity → writes `staging/cleaned/{weather,osm_roads,routes,disruptions}_clean.csv`.
3. **Load (full reload — truncates via `DELETE FROM` before inserting):**
   - `etl/load_to_tidb.py` — Deletes all rows from 8 tables in child-to-parent order, then inserts `DimLocation` → `DimRoute` → `DimSource` → `DimDisruptionType` → `DimDate` → `FactWeatherDaily` → `FactDisruption` → `DimRoadSegment`, commits, and prints row counts.

### Legacy / Exploratory Scripts (Not Used by `load_to_tidb.py`)

- `etl/fetch_weather.py` + `etl/routes.csv` + `raw/weather/L1..L8.json` + `staging/weather_daily.csv` (earlier v1 iteration).
- `etl/explore_nasa.py` + `raw/incidents/nasa_glc.csv` (8.48 MB NASA Global Landslide Catalog).
- `etl/pamirtimes_sitemap.py` + `etl/pt_year_check.py` + `raw/news/pamirtimes/*.xml` + `staging/pamirtimes_all_urls.csv` + `staging/pamirtimes_candidates.csv` (356 URL slug candidates matching Gilgit/Hunza/KKH + road/closure keywords — NOT yet extracted into facts).
- `etl/check_route_snap_points.py`, `etl/validate_ors_routes.py`, `etl/profile_data.py` (inspection/QA helpers).

**Refresh mode:** **Static** (manual one-time batch scripts; no scheduler, cron, or incremental refresh pipeline exists).

---

## 9. Power BI (`project.pbix`)

- **Source & publish status:** Uploaded as a local `.pbix` file containing an embedded 1.41 MB `DataModel`. `Metadata` reports `{"Version":5,"AutoCreatedRelationships":[],"CreatedFrom":"Cloud","CreatedFromRelease":"2026.12"}`, suggesting it was edited in or downloaded from Power BI Service. **No published URL (`app.powerbi.com/view?r=...`) or workspace/report IDs are stored inside the file** — must be confirmed by the student to choose Embed Option A / B / C / D.
- **Note on DAX formulas:** Exact DAX expressions are stored inside the binary XPress9-compressed `DataModel` and cannot be read as plain text from the archive. The exact **measure names** referenced in the report's visual JSON files are listed below; please confirm their formulas in Power BI Desktop so the web app's SQL matches DAX (SRD DA-7).
- **Theme note:** The PBIX uses `#26415E` (navy) / `#A8B58A` / `#FFF7E6` / `Georgia`. Per Ground Rule 8, the website will strictly follow the SRD's travel-journal design system instead.
- **Typo noticed:** Page 3 chart title reads `"Disruption Reports by Loation"`.

### Page-by-Page Inventory (4 Pages, 48 Visuals)

#### Page 1: `Route Overview` (1920×1080 — 11 visuals)
- **KPI cards (`cardVisual`):** `DimRoute.Total Routes`, `DimRoute.Average Route Distance (km)`, `DimRoute.Longest Route (km)`, `DimRoute.Average Estimated Duration (hrs)`
- **Visuals:**
  - `clusteredBarChart` — *Route Distance Comparison* (`route_name`, `distance_km`, `estimated_duration_hours`, `origin_name`, `destination_name`)
  - `clusteredBarChart` — *Estimated Travel Duration by Route* (`route_name`, `estimated_duration_hours`, `distance_km`, `origin_name`, `destination_name`)
  - `tableEx` — *Route Details* (`route_name`, `origin_name`, `destination_name`, `distance_km`, `estimated_duration_hours`)
  - `textbox` — *"RouteAware - Dashboard Overview"*
- **Slicers:** `Origin name` (`DimRoute.origin_name`), `Destination name` (`DimRoute.destination_name`), `Routing profile` (`DimRoute.routing_profile`)

#### Page 2: `Weather Analysis` (2050×1150 — 12 visuals)
- **KPI cards:** `FactWeatherDaily.Total Weather Observations`, `FactWeatherDaily.Average Maximum Temperature`, `FactWeatherDaily.Average Minimum Temperature`, `FactWeatherDaily.Total Precipitation (mm)`
- **Visuals:**
  - `barChart` — *Average Temperature by Location* (`DimLocation.location_name`, `Average Temperature`)
  - `clusteredColumnChart` — *Precipitation by Months* (`DimDate.month_name`, `Average Precipitation (mm)`)
  - `lineChart` — *Temperature Trends* (`DimDate.full_date`, `temperature_max`, `temperature_min`, `Average Temperature`)
  - `columnChart` — *Snowfall by Location* (`DimLocation.location_name`, `Total Snowfall (cm)`)
  - `textbox` — *"RouteAware -  Weather Analysis"*
- **Slicers:** `Location` (`DimLocation.location_name`), `Month` (`DimDate.month_name`), `Year` (`DimDate.year`)

#### Page 3: `Road Disruption Analysis` (1920×1080 — 12 visuals)
- **KPI cards:** `FactDisruption.Total Disruption Reports`, `FactDisruption.Verified Disruption Reports`, `FactDisruption.Synthetic Disruption Reports`, `FactDisruption.Average Disruption Duration (hrs)`
- **Visuals:**
  - `lineChart` — *Disruption Reports over time* (`DimDate.full_date` Date Hierarchy → `Total Disruption Reports`)
  - `clusteredColumnChart` — *Disruption Reports by Type* (`DimDisruptionType.disruption_type`, `Total Disruption Reports`)
  - `clusteredBarChart` — *Disruption Reports by Loation* (`DimLocation.location_name`, `Total Disruption Reports`)
  - `barChart` — *Average Disruption Duration by Location* (`DimLocation.location_name`, `Average Disruption Duration (hrs)`)
  - `textbox` — *"RouteAware -  Road Disruption Analysis"*
- **Slicers:** `Location` (`DimLocation.location_name`), `Disruption Type` (`DimDisruptionType.disruption_type`), `Year` (`DimDate.full_date` hierarchy Year)

#### Page 4: `Integrated Route & Weather Insights` (1920×1080 — 13 visuals)
- **KPI cards:** `DimDate.Total Locations`, `FactWeatherDaily.Total Weather Observations`, `DimDate.Locations with Weather Data`, `DimDate.Locations with Disruption Reports` *(note: these 3 location-count measures sit on `DimDate` in the model)*
- **Visuals:**
  - `lineChart` (untitled) — `DimLocation.location_name`, `Average Temperature`
  - `clusteredBarChart` — *Average Temperature by Location* (`DimLocation.location_name`, `Average Temperature`)
  - `clusteredColumnChart` — *Disruption Reports by Location* (×2 visuals: one titled, one untitled) (`DimLocation.location_name`, `Total Disruption Reports`)
  - `clusteredColumnChart` — *Weather Observation Coverage* (`DimLocation.location_name`, `Total Weather Observations`)
  - `textbox` — *"RouteAware - Route & Weather Insights"* (+ 1 empty textbox)
- **Slicers:** `Year` (`DimDate.full_date` hierarchy Year), `Location` (`DimLocation.location_name`)

---

## 10. Geographic Data

- **Location coordinates:** **YES.** Both `etl/locations.csv` and `DimLocation` store WGS84 `latitude` and `longitude` for all 7 locations (`RA01`–`RA07`), spanning Gilgit (`35.9202, 74.3080`) / Jaglot (`35.7000, 74.6167`) up to Khunjerab Pass (`36.8504, 75.4284`).
- **Route line geometry:** **Exists in staging/raw, NOT loaded into `DimRoute`.**
  - `staging/cleaned/routes_clean.csv` and `raw/openrouteservice/R01.json`–`R06.json` contain full OpenRouteService **encoded polyline strings** (`geometry` field, e.g., 654–6,866 chars per route).
  - `etl/load_to_tidb.py` does **not** insert `geometry` into `DimRoute`.
  - **Map impact (FR-3.5):** A real Leaflet + CARTO Positron map with pins is immediately possible from `DimLocation`. For **actual road-following route lines** (instead of dashed "schematic" connectors), we can either add an additive `route_geometry` / `routes_geometry` source (e.g., new DB table or read-only JSON endpoint derived from `staging/cleaned/routes_clean.csv`) — awaiting your approval in Phase 2.
- **Road network geometry:** `DimRoadSegment` stores 2,646 OSM ways with JSON coordinate arrays (`geometry`), unlinked to `DimRoute`.

---

## 11. Critical Gaps & Conflicts to Resolve Before Phase 2

1. **No backend API exists** — must be built from scratch to satisfy BR-1..BR-8 (read-only REST API with parameterized SQL, CORS, consistent `{ data, meta }` / `{ error }` envelope).
2. **No frontend exists** — must be built from scratch (default SRD React + Vite + TS stack).
3. **No SQL DDL committed** — `sql/` is empty; we need either live TiDB access or a `SHOW CREATE TABLE` / schema dump to verify exact types, indexes, PK/FK constraints, views, and stored procedures.
4. **Local developer tooling check** (read-only check on this machine):
   - `node`, `npm`, `npx`, `git`, `python`, `mysql` are **not on `PATH`**.
   - Folders detected: `C:\Program Files\MySQL` and `C:\Users\Itcomplex\AppData\Local\Programs\Python`.
   - **Node.js (LTS)** will need to be installed for a React + Vite frontend (and `git` if using version control).
5. **Major SRD data-accuracy conflict (DA-1 vs. `FactDisruption`):**
   - All **250 rows** of `FactDisruption` are **100% synthetic test data** (`is_synthetic = 1`, `source_type = "Synthetic Test Data"`, generated by `etl/generate_road_disruptions.py`).
   - Meanwhile, the SRD specifies "documented road closures and accessibility reports" and forbids synthetic observations (DA-1).
   - **Proposed fix (do NOT silently fake or hide):** Either (a) keep `FactDisruption` wired transparently with an unmistakable *"Synthetic / Simulated Test Data (is_synthetic = 1) — NOT real documented closures"* banner & badge on every Road Conditions visual (matching Power BI's `Synthetic Disruption Reports` vs `Verified Disruption Reports` split!), or (b) clarify whether you have real documented closures to load instead (e.g., extracted from `pamirtimes_candidates.csv` or `nasa_glc.csv`).
6. **Missing schema links & columns for full SRD functionality:**
   - `DimRoute` stores `origin_name` / `destination_name` instead of `origin_id` / `destination_id` (we can join on `DimLocation.location_name`, or add ID columns later, without breaking existing columns).
   - `DimRoute` has no `region` column (SRD FR-3.1 mentions filtering by region; we can drop/adapt the region filter per DA-10 unless you define a mapping).
   - `DimRoute` has no `geometry` column (needed for real route polylines on the Leaflet map instead of schematic lines).
   - `FactWeatherDaily` has `temperature_max` and `temperature_min`, but no precomputed `temperature_avg` column (SQL will compute `(temperature_max + temperature_min) / 2` — pending DAX confirmation).
   - `load_to_tidb.py` and `test_tidb_connection.py` hardcode macOS/Linux SSL path `/etc/ssl/cert.pem`, which fails on Windows.
7. **No `.env` or `.env.example` exists** (only ignored in `.gitignore`).
8. **Power BI embed config missing** (no published URL / workspace ID / report ID yet).

---

## What Already Exists and Works

- Complete, clean, reproducible **Python ETL pipeline** (`etl/`) with data-validation `assert` checks (`clean_data.py`).
- **4 validated, cleaned datasets** in `staging/cleaned/` ready for loading:
  - `weather_clean.csv` — 12,782 daily Open-Meteo records (7 locations × 1,826 days, `2021-01-01` to `2025-12-31`, 0 NULLs, including precipitation, snowfall, and wind speed).
  - `routes_clean.csv` — 6 OpenRouteService `driving-car` routes (`R01`–`R06`) with distances, estimated durations, and encoded polyline geometries.
  - `disruptions_clean.csv` — 250 clearly flagged **synthetic** disruption events (`is_synthetic = 1`).
  - `osm_roads_clean.csv` — 2,646 Overpass API OSM road segments with geometry.
- **TiDB loader & connection test** (`load_to_tidb.py`, `test_tidb_connection.py`) reading credentials safely from environment variables (zero hardcoded secrets).
- **Point coordinates** (`latitude`, `longitude`) for all 7 locations in `etl/locations.csv` / `DimLocation`.
- **Working Power BI report (`project.pbix`)** with 4 designed pages, 48 visuals, 8-table star schema layout, and named measures.
- **Raw exploratory incident/news archives** (`raw/incidents/nasa_glc.csv` and `raw/news/pamirtimes/` + `staging/pamirtimes_candidates.csv`, 356 candidate URLs) preserved for future real-incident ingestion if desired.

## What Must Be Built

- **Backend REST API** (read-only, parameterized SQL, CORS enabled, `{ data, meta }` / `{ error }` envelope, configurable Windows-compatible SSL CA) covering all 11–12 endpoints in Section 4.
- **Frontend web app** (default SRD stack: React + Vite + TypeScript + React Router + Tailwind CSS + Recharts + Leaflet + Lucide React + TanStack Query) implementing the 7 SRD routes (`/`, `/dashboard`, `/routes`, `/routes/:id`, `/weather`, `/road-conditions`, `/analytics`, `/about` + 404) with the travel-journal design system.
- **Route polyline data source** (additive read-only table or API reading `staging/cleaned/routes_clean.csv` encoded polylines) if you want real road-following lines on the Leaflet map.
- **`.env.example` files** (backend and frontend) documenting all required environment variables without secrets.
- **Power BI embed integration** (Option A / B / C / D) on `/analytics`, plus fallback view and KPI alignment.
- **Comprehensive `README.md`** explaining how to install dependencies, configure `.env`, and run both backend and frontend.

---

## Questions for the Student (Please Answer Before Phase 2)

1. **Missing backend & database access:**
   - Do you have a separate backend repository/folder that wasn't included in `Routeaware-v2-main.zip`, or should we build a brand-new read-only backend API (e.g., **Python FastAPI** — recommended since your ETL is already Python — or **Node.js/Express**)?
   - Is your **TiDB Cloud** database currently live and loaded with the exact 8 tables from `load_to_tidb.py`? (If yes, do NOT paste secrets in chat — just confirm, and let us know if you can share a `SHOW CREATE TABLE` SQL dump and list of any SQL views/stored procedures.) Or would you prefer running against a local MySQL database loaded from `staging/cleaned/*.csv`?
2. **Synthetic `FactDisruption` data (critical for DA-1):**
   - Since all 250 rows of `FactDisruption` have `is_synthetic = 1`, how should `/road-conditions` and `/dashboard` treat them?
     - **Option 1 (Recommended for honesty):** Display them with a prominent *"Synthetic / Simulated Test Data — NOT real documented closures"* label and badge, matching Power BI's `Synthetic Disruption Reports` measure (and `Verified Disruption Reports = 0`).
     - **Option 2:** Hide/exclude disruption charts with a *"No verified real-world disruption records in this dataset"* notice until real records are loaded.
3. **Power BI embed option (Phase 5):**
   - Is `project.pbix` already published to the Power BI Service? If yes, which embed option can your university tenant use?
     - **Option A:** Public "Publish to web" link (`https://app.powerbi.com/view?r=...`)
     - **Option B:** Secure embed URL (requires Microsoft sign-in for viewers)
     - **Option C:** Power BI Embedded (requires Azure Entra app registration + capacity)
     - **Option D:** Exported PNG snapshots + download link (if publishing is disabled)
4. **Power BI DAX verification:**
   - Can you paste the DAX formulas from Power BI Desktop for `Average Temperature`, `Verified Disruption Reports`, `Synthetic Disruption Reports`, `Average Precipitation (mm)`, `Total Snowfall (cm)`, `Total Weather Observations`, `Average Route Distance (km)`, and `Average Estimated Duration (hrs)` so our backend SQL matches Power BI exactly (DA-7)?
5. **Map route lines & coordinates (Phase 2/3):**
   - Please confirm the 7 coordinates in `etl/locations.csv` are correct.
   - May we expose the existing OpenRouteService **encoded polyline geometry** from `staging/cleaned/routes_clean.csv` so the Leaflet map draws real road-following routes (instead of dashed schematic lines)?
6. **Workspace & runtime setup:**
   - Can you extract `Routeaware-v2-main.zip` and `project.pbix` into a local folder and open it as your active Antigravity workspace?
   - Notice `node`/`npm` and `git` are not currently on `PATH` — please confirm whether you can install **Node.js LTS** (and optionally `git`) before Phase 3.
7. **Branding & photography (for Phase 3):**
   - What team member names, course title, and university name should appear on `/about` and the footer?
   - Do you have your own scenic photos of Hunza, Attabad Lake, Passu Cones, Gilgit, and KKH, or should we source properly licensed photos (Unsplash / Pexels / Wikimedia Commons) with a `CREDITS.md` file?

> [!NOTE]
> **Answers to the 4 SRD p. 15 open questions (summary):**
> - *Backend framework & port?* **None exists** in the uploaded archive.
> - *Lat/lon for locations?* **Yes** — all 7 locations have `latitude`/`longitude` in `DimLocation` (and ORS polylines exist in `staging/cleaned/routes_clean.csv`, not loaded into `DimRoute`).
> - *Snowfall & wind populated?* **Yes** — 0 NULLs on both; `wind_speed_max_kmh` > 0 on 100% of rows; `snowfall_cm` > 0 on 2,293 / 12,782 rows (17.9%).
> - *How are road-condition reports stored?* In `FactDisruption` (250 **synthetic** rows, `is_synthetic = 1`), with `event_id`, `route_id`, `location_id`, `start_date_id`, `end_date_id`, `disruption_type_id`, `source_id`, `severity` (`Low`/`Medium`/`High`), `road_status` (`Open`/`Delayed`/`Partially Open`/`Closed`), `duration_hours`, `description`, `is_synthetic`, `generation_method`.
