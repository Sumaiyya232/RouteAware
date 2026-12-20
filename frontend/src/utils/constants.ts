export const DISCLAIMER_SHORT = 'Historical data, not live conditions';
export const DISCLAIMER_FULL =
  'RouteAware shows historical and simulated data for academic analysis only. It is not a live traffic, weather, or road-safety service.';

export const SEPARATION_NOTICE =
  'Road-condition reports are recorded events stored separately from weather observations. Weather observations are never counted, treated, or implied as road closures.';

export const SYNTHETIC_NOTICE =
  'Source note: Road-condition events currently loaded in FactDisruption are labelled synthetic test data (is_synthetic = 1, simulated scenario records) — not real documented closures.';

export const SEASON_DEFINITION =
  'Season definition (from DimDate): Winter = Dec–Feb, Spring = Mar–May, Summer = Jun–Aug, Autumn = Sep–Nov.';

export const SEASON_ORDER = ['Winter', 'Spring', 'Summer', 'Autumn'] as const;

export interface PowerBIReportMeta {
  key: 'route-overview' | 'weather-analysis' | 'road-disruption' | 'integrated-insights';
  title: string;
  pbixPageName: string;
  /** Internal page id (PBIR section name) inside project.pbix, used as the `pageName` embed parameter. */
  pbixPageId: string;
  description: string;
  kpis: string[];
  visuals: string[];
  slicers: string[];
}

/**
 * Exact inventory extracted from powerbi/project.pbix during Phase 1 inspection.
 * pbixPageId is used to open the matching page of an exported PDF/image.
 */
export const POWERBI_REPORTS: PowerBIReportMeta[] = [
  {
    key: 'route-overview',
    title: 'Route Overview',
    pbixPageName: 'Route Overview',
    pbixPageId: '107e1a3020a04030e674',
    description: 'Headline route count, distances, and estimated driving-car durations across the six corridors.',
    kpis: [
      'Total Routes',
      'Average Route Distance (km)',
      'Longest Route (km)',
      'Average Estimated Duration (hrs)',
    ],
    visuals: [
      'Route Distance Comparison (clustered bar chart)',
      'Estimated Travel Duration by Route (clustered bar chart)',
      'Route Details (table)',
    ],
    slicers: ['Origin name', 'Destination name', 'Routing profile'],
  },
  {
    key: 'weather-analysis',
    title: 'Weather Analysis',
    pbixPageName: 'Weather Analysis',
    pbixPageId: '40b532b2d11267d88ae2',
    description: 'Historical temperature, precipitation, and snowfall observations from Open-Meteo Archive.',
    kpis: [
      'Total Weather Observations',
      'Avg. Daily High Temperature (°C)',
      'Avg. Daily Low Temperature (°C)',
      'Cumulative Precipitation (mm) per Observation',
    ],
    visuals: [
      'Average Temperature by Location (bar chart)',
      'Precipitation by Months (clustered column chart)',
      'Temperature Trends (line chart)',
      'Cumulative Snowfall by Location (cm) (column chart)',
    ],
    slicers: ['Location', 'Month', 'Year'],
  },
  {
    key: 'road-disruption',
    title: 'Road Disruption Analysis',
    pbixPageName: 'Road Disruption Analysis',
    pbixPageId: '9eb94742278fad495f15',
    description: 'Disruption report counts, categories, and durations split explicitly by Verified vs. Synthetic.',
    kpis: [
      'Total Disruption Reports',
      'Verified Disruption Reports',
      'Synthetic Disruption Reports',
      'Average Disruption Duration (hrs)',
    ],
    visuals: [
      'Disruption Reports over time (line chart)',
      'Disruption Reports by Type (clustered column chart)',
      'Disruption Reports by Location (clustered bar chart)',
      'Average Disruption Duration by Location (bar chart)',
    ],
    slicers: ['Location', 'Disruption Type', 'Year'],
  },
  {
    key: 'integrated-insights',
    title: 'Integrated Route & Weather Insights',
    pbixPageName: 'Integrated Route & Weather Insights',
    pbixPageId: 'b240466aaec06baaca42',
    description: 'Side-by-side location coverage, temperature vs. precipitation scatter, and weather averages.',
    kpis: [
      'Total Locations',
      'Total Weather Observations',
      'Locations with Weather Data',
      'Locations with Disruption Reports',
    ],
    visuals: [
      'Temperature vs Precipitation (scatter chart)',
      'Average Temperature by Location (clustered bar chart)',
      'Average Precipitation by Location (clustered column chart)',
      'Weather Observation Coverage (clustered column chart)',
    ],
    slicers: ['Location', 'Year'],
  },
];

export const ROUTE_IDS_INFO = {
  // Exact mapping keys only — no numeric data or fake statistics!
  R01: 'Gilgit to Jaglot',
  R02: 'Gilgit to Aliabad',
  R03: 'Aliabad to Karimabad',
  R04: 'Karimabad to Attabad Lake',
  R05: 'Attabad Lake to Passu',
  R06: 'Passu to Khunjerab Pass',
} as const;
