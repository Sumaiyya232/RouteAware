# RouteAware V2 — Northern Pakistan Route Analytics

A university Data Warehousing & Business Intelligence (DWBI) project analysing historical route corridors, Open-Meteo daily weather observations, and labelled road-condition scenarios across Gilgit, Hunza, and the Karakoram Highway (KKH).

> **Historical Data Notice:** RouteAware displays historical and simulated data for academic analysis only. It is **not** a live traffic, weather, or road-safety service.

---

## Project Structure

```text
routeaware/
├── backend/              # Read-only FastAPI REST API + local MySQL seed script
│   ├── app/              # FastAPI app, DB pool, and 11 read-only endpoints
│   ├── scripts/          # seed_local_mysql.py (loads staging/cleaned/*.csv into MySQL)
│   ├── .env.example      # Backend environment variable template
│   └── requirements.txt
├── frontend/             # React 18 + Vite + TypeScript + Tailwind travel-journal UI
│   ├── src/              # API layer, TanStack Query hooks, Recharts, Leaflet map (keyless OSM tiles), 7 pages + 404
│   └── .env.example      # Frontend environment variable template
├── etl/                  # Python ETL scripts (Open-Meteo, OpenRouteService, Overpass, TiDB loader)
├── sql/                  # routeaware_local_schema.sql (MySQL 8.0 star schema DDL)
├── staging/cleaned/      # Validated CSV datasets ready for warehouse loading
├── powerbi/              # project.pbix (4-page Power BI Desktop report)
└── docs/                 # Phase 1–3 reports, plan, and CREDITS.md
```

---

## Put it online (Vercel, free, no card)

See **[DEPLOY_VERCEL.md](DEPLOY_VERCEL.md)**. The website and the FastAPI backend deploy together as one Vercel project: `vercel.json` builds the site and `api/index.py` runs the API at `/api/...` on the same address. Your TiDB details go only in Vercel's Environment Variables.

---

## Quick Start (Local MySQL + FastAPI + React)

### Prerequisites
- **MySQL 8.0** running locally (service `MySQL80`)
- **Python 3.11+**
- **Node.js LTS** (`v18+` / `v20+` / `v26+`)

### 1. Configure & Seed Local MySQL (`backend/`)

1. Copy `backend/.env.example` to `backend/.env` and fill in your local MySQL `DB_PASSWORD` (never commit `.env`):
   ```powershell
   cd backend
   Copy-Item .env.example .env
   ```
2. Install Python dependencies and seed the `routeaware` MySQL database from `staging/cleaned/*.csv`:
   ```powershell
   python -m pip install -r requirements.txt
   python scripts/seed_local_mysql.py
   ```
   *(If `python` is not on your PATH on Windows, use the full path, e.g. `C:\Users\<You>\AppData\Local\Programs\Python\Python315\python.exe`.)*

### 2. Start the Read-Only Backend API (`http://localhost:8000`)

```powershell
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Verify it is running by opening `http://localhost:8000/api/health` or `http://localhost:8000/api/meta`.

### 3. Start the Frontend (`http://localhost:5173`)

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173` in Chrome, Edge, Firefox, or Safari.

---

## Environment Variables

### `backend/.env`
| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `DB_HOST` | `127.0.0.1` | MySQL or TiDB host |
| `DB_PORT` | `3306` | MySQL port (`4000` for TiDB Cloud) |
| `DB_USER` | `root` | Database user (read-only user recommended for API) |
| `DB_PASSWORD` | *(empty)* | Database password |
| `DB_DATABASE` | `routeaware` | Target schema name |
| `DB_SSL_CA` | *(empty)* | Leave empty for local MySQL; set `auto` for TiDB Cloud |
| `FRONTEND_ORIGINS` | `http://localhost:5173,…:4173` | Allowed CORS origins |
| `FRONTEND_ORIGIN_REGEX` | *(empty)* | Optional regex of allowed origins (used on Render) |

### `frontend/.env`
| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `http://localhost:8000` | Backend API base URL |

---

## Map (no API key needed)

The maps use **Leaflet** with free, keyless tiles: **OpenStreetMap** (shown in a soft pastel tint by default, or in its standard colours) and **OpenTopoMap** for terrain. Switch styles with the pill in the top-right corner of any map. No key, account or `.env` setting is needed; the tiles just need an internet connection.

> The map previously used CARTO Positron tiles. CARTO now stamps an **"API KEY REQUIRED"** watermark on tiles requested without a key, which is why that message appeared on the map.

## Power BI page

The **Power BI** page shows all four `project.pbix` pages in two ways:

1. **Built-in report (default, needs nothing).** The same KPIs, visuals and slicers as each PBIX page, drawn by the app from the same warehouse data through the API. You don't need a Power BI account or Publish to web. Click bars or dots to slice.
2. **Exported PDF / image.** In Power BI Desktop choose **File → Export → Export to PDF** and save the PDF in `frontend/public/powerbi/` (any file name works). Each tab opens the matching PDF page. You can also save page screenshots as `route-overview.png` / `1.png` etc. See `frontend/public/powerbi/README.txt`.

---

## Data Accuracy & Attribution

- **Weather (`FactWeatherDaily`):** 12,782 daily observations (`2021-01-01` to `2025-12-31`) from Open-Meteo Historical Archive across 7 locations.
- **Routes (`DimRoute`):** 6 corridors (`R01`–`R06`) from OpenRouteService (`driving-car` profile); durations are **estimated durations**, not live travel times.
- **Road Conditions (`FactDisruption`):** 250 simulated scenario events (`is_synthetic = 1`), clearly labelled as **Synthetic test data** across every UI surface and kept visually/analytically separate from weather observations.
- **Visuals:** See [`docs/CREDITS.md`](docs/CREDITS.md) for image credits and replacement instructions.
