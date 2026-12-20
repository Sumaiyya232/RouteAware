Power BI snapshots for the "Exported PDF / image" view (no Power BI Service or Publish to web needed)

1. In Power BI Desktop, open powerbi/project.pbix.
2. Choose File > Export > Export to PDF.
3. Save the PDF in THIS folder (frontend/public/powerbi/). Any file name works.

Each tab on the Power BI page opens the matching PDF page:
1 Route Overview, 2 Weather Analysis, 3 Road Disruption Analysis, 4 Integrated Route & Weather Insights.

Optional: page screenshots take priority over the PDF. Name them after the page key or number, e.g.
route-overview.png, weather-analysis.png, road-disruption.png, integrated-insights.png, or 1.png, 2.png, page3.png.

If the app doesn't pick up a new file, stop "npm run dev" (Ctrl + C) and start it again.
