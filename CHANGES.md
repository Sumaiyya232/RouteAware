# RouteAware: frontend polish, map fix and Power BI fix

## Map: "API KEY REQUIRED" fixed
- **Cause:** the maps used CARTO Positron tiles (`basemaps.cartocdn.com`). CARTO now stamps an "API KEY REQUIRED" watermark on tiles requested without a key.
- **Fix:** Leaflet now uses keyless tiles only: OpenStreetMap (soft pastel tint by default, or standard colours) and OpenTopoMap (terrain). No key, account or `.env` value needed.
- New map features: a style switcher (Pastel / Standard / Terrain, remembered per browser), a different pastel colour per corridor with a clickable legend, hover tooltips on routes and pins, a "fit all routes" button, full screen, a km scale bar, scroll-zoom that turns on after you click the map (so the page scrolls normally), and a friendly notice if tiles can't load (for example, when offline).
- Route detail maps zoom in closer on short corridors.

## Power BI fixed (works without Publish to web)
- **Built-in report view (default).** It rebuilds all four PBIX pages (Route Overview, Weather Analysis, Road Disruption Analysis, Integrated Route & Weather Insights) with their KPIs, visuals and slicers, live from your warehouse through the API. You don't need a Power BI account. Bars and dots are clickable to slice.
- **Exported PDF / image view:** export the report from Power BI Desktop (File → Export → Export to PDF) into `frontend/public/powerbi/`. Any PDF file name is found automatically, and each tab opens the matching PDF page. Per-page screenshots (`route-overview.png`, `1.png`, …) also work. In dev, the page refreshes by itself when a file is added.
- The Live Power BI (embed) view and its `VITE_PBI_*` settings were removed.
- Tabs are linked to the URL (`/analytics?page=weather-analysis`) and work with the arrow keys.

## More interactive (same pastel journal design)
- **Route Explorer:** hovering a route card lights up its line on the map and hovering a line highlights its card. Clicking a line scrolls to its card with a soft pulse. Picking a second route to compare scrolls down to the comparison.
- **Dashboard:** clicking a corridor on the map or a bar in Route Distance Comparison filters the whole dashboard to that route. Click it again to clear the filter.
- **Road Conditions:** clicking a bar in Reports by Location, Month or Category filters the page to it. Click it again to clear.
- **Weather heatmap:** hovering a square shows its value.
- KPI numbers count up gently. This is skipped when the device asks for reduced motion.
- Route card photos zoom slightly on hover and load lazily.

## Mochi, the guide cat
- A cute pastel cat sits in the bottom-right corner of every page. It blinks, swishes its tail, follows your cursor with its eyes, hops when you hover over it, and every so often takes a little stroll along the bottom of the screen.
- Click Mochi for tips about the page you're on. Use the arrows to step through them. Some tips have a button that takes you to the right page.
- It pops up once on your first visit. "Hide Mochi" tucks it away as a small paw button (remembered in your browser), and clicking the paw brings it back. Escape closes the bubble.
- The animations switch off for anyone whose device asks for reduced motion. The code is in `frontend/src/components/guide/CatGuide.tsx`, and the tips are easy to edit at the top of that file.

## Ready for Render
- `render.yaml` sets up a free FastAPI web service (`routeaware-api`) and a free static site (`routeaware`) in one click. The DB host, user, password and database name are asked for in Render's dashboard and never stored in files.
- The API accepts a regex of allowed sites (`FRONTEND_ORIGIN_REGEX`), so it keeps working if Render adds a suffix to the site URL. `VITE_API_BASE_URL` also accepts a bare host.
- `.gitignore` now also skips `node_modules`, `dist` and virtualenvs. `backend/.env` is left out of the zip on purpose.
- See `DEPLOY_RENDER.md`.

## Bug fixes
- Route search sent an API request on every keystroke and flashed loading skeletons. It now waits until you pause typing and keeps the current list on screen while it loads.
- In the precipitation heatmap, the December column was cut off and needed a sideways scroll. It now fits.
- Fixed the lint warnings: unstable `useMemo` dependencies in Route Explorer and a Fast Refresh warning in Sidebar.
- The backend now also allows `http://localhost:4173` (`npm run preview`) by default, so the production preview no longer fails on CORS.

## Files changed
`frontend/src/components/routes/RouteMap.tsx`, `RouteCard.tsx`, `components/powerbi/PowerBIReportCard.tsx` (replaces PowerBIEmbedCard.tsx),
`components/powerbi/BuiltInReport.tsx` (new), `components/powerbi/ExportedReport.tsx` (new), `frontend/public/powerbi/README.txt` (new), `pages/Analytics.tsx`, `RouteExplorer.tsx`, `Dashboard.tsx`, `RoadConditions.tsx`, `About.tsx`,
`components/charts/HeatmapCard.tsx`, `components/ui/KpiCard.tsx`, `components/layout/Sidebar.tsx`,
`hooks/useRoutes.ts`, `components/guide/CatGuide.tsx` (new), `App.tsx`, `utils/constants.ts`, `styles/globals.css`, `styles/tokens.css`,
`frontend/.env.example`, `frontend/.env` (Power BI settings removed), `vite.config.ts` (lists files in public/powerbi), `package.json` (+@types/node, dev only), `backend/app/main.py`,
`backend/.env.example`, `render.yaml` (new), `DEPLOY_RENDER.md` (new), `.gitignore`, `frontend/src/api/client.ts`, `README.md`. `frontend/dist` was rebuilt.
