/**
 * Central Recharts theme — ONE source of truth referencing CSS custom properties.
 * Fixed series order & semantic meanings from SRD p. 4:
 *   1 sage     -> Wind
 *   2 blush    -> Temperature
 *   3 sky      -> Precipitation
 *   4 lavender -> Snowfall
 *   5 honey    -> Only if a 5th series is unavoidable
 *   closure    -> --danger-soft
 */

export const CHART_COLORS = {
  sage: 'var(--chart-sage)',
  blush: 'var(--chart-blush)',
  sky: 'var(--chart-sky)',
  lavender: 'var(--chart-lavender)',
  honey: 'var(--chart-honey)',
  closure: 'var(--danger-soft)',
  grid: 'var(--line)',
  axisText: 'var(--forest-muted)',
  ink: 'var(--forest)',
} as const;

export const CHART_SERIES_ORDER = [
  CHART_COLORS.sage,
  CHART_COLORS.blush,
  CHART_COLORS.sky,
  CHART_COLORS.lavender,
  CHART_COLORS.honey,
] as const;

export const AXIS_TICK_STYLE = {
  fill: CHART_COLORS.axisText,
  fontSize: 12,
  fontFamily: 'var(--font-body)',
};

export const GRID_STYLE = {
  stroke: CHART_COLORS.grid,
  strokeDasharray: '4 4',
  vertical: false,
};

export const TOOLTIP_STYLE = {
  backgroundColor: 'var(--card)',
  border: '1px solid var(--line)',
  borderRadius: '14px',
  boxShadow: 'var(--shadow-soft)',
  color: 'var(--forest)',
  fontSize: '13px',
  fontFamily: 'var(--font-body)',
  padding: '10px 14px',
};

export const BAR_RADIUS_TOP: [number, number, number, number] = [8, 8, 0, 0];
export const BAR_RADIUS_RIGHT: [number, number, number, number] = [0, 8, 8, 0];
