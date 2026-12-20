/**
 * Single formatting module for all RouteAware units and dates.
 * Every numeric value uses consistent precision and unit labels.
 */

const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatNumber(value: number | null | undefined, digits = 0): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatKm(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `${formatNumber(value, digits)} km`;
}

export function formatDurationHours(hours: number | null | undefined): string {
  if (hours === null || hours === undefined || Number.isNaN(hours)) return '—';
  const totalMinutes = Math.round(hours * 60);
  const wholeHours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (wholeHours === 0) return `${mins} min`;
  if (mins === 0) return `${wholeHours} h`;
  return `${wholeHours} h ${mins} min`;
}

export function formatHoursDecimal(hours: number | null | undefined, digits = 2): string {
  if (hours === null || hours === undefined || Number.isNaN(hours)) return '—';
  return `${formatNumber(hours, digits)} h`;
}

export function formatTempC(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `${formatNumber(value, digits)} °C`;
}

export function formatMm(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `${formatNumber(value, digits)} mm`;
}

export function formatCm(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `${formatNumber(value, digits)} cm`;
}

export function formatWindKmh(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `${formatNumber(value, digits)} km/h`;
}

export function formatMonthYear(year: number, month: number): string {
  const abbr = MONTH_ABBR[month - 1] ?? String(month);
  return `${abbr} ${year}`;
}

export function formatMonthShort(month: number): string {
  return MONTH_ABBR[month - 1] ?? String(month);
}

export function formatDateShort(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!year || !month || !day) return isoDate;
  return `${day} ${MONTH_ABBR[month - 1] ?? month} ${year}`;
}

export function formatPeriodRange(from?: string | null, to?: string | null): string {
  if (!from && !to) return 'Period not reported';
  if (from && to) return `${formatDateShort(from)} – ${formatDateShort(to)}`;
  return formatDateShort(from ?? to);
}
