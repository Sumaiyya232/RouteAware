import { useEffect, useState, type ReactNode } from 'react';

const NUMERIC_VALUE = /^-?[\d,]+(\.\d+)?$/;

/** Gently counts a formatted number up from zero (skipped for reduced motion or non-numbers). */
function useCountUp(value: string, durationMs = 700): string {
  const [display, setDisplay] = useState(value);
  useEffect(() => {
    const trimmed = value.trim();
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !NUMERIC_VALUE.test(trimmed)) {
      setDisplay(value);
      return;
    }
    const target = Number(trimmed.replace(/,/g, ''));
    const decimals = trimmed.includes('.') ? trimmed.split('.')[1].length : 0;
    const grouped = trimmed.includes(',') || Math.abs(target) >= 1000;
    const fmt = (n: number) =>
      n.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
        useGrouping: grouped,
      });
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(t >= 1 ? value : fmt(target * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, durationMs]);
  return display;
}

export type PastelTone = 'sage' | 'blush' | 'sky' | 'lavender' | 'danger' | 'ivory';

interface KpiCardProps {
  label: string;
  value: string;
  unit?: string;
  sourceNote?: string;
  icon: ReactNode;
  tone?: PastelTone;
  badge?: ReactNode;
  className?: string;
}

const BG_MAP: Record<PastelTone, string> = {
  sage: 'bg-sage-100',
  blush: 'bg-blush-100',
  sky: 'bg-sky-100',
  lavender: 'bg-lavender-100',
  danger: 'bg-danger-soft-100',
  ivory: 'bg-ivory',
};

const ICON_BG_MAP: Record<PastelTone, string> = {
  sage: 'bg-card border-sage',
  blush: 'bg-card border-blush',
  sky: 'bg-card border-sky',
  lavender: 'bg-card border-lavender',
  danger: 'bg-card border-danger-soft',
  ivory: 'bg-card border-line',
};

export function KpiCard({
  label,
  value,
  unit,
  sourceNote,
  icon,
  tone = 'sage',
  badge,
  className = '',
}: KpiCardProps) {
  const shownValue = useCountUp(value);
  return (
    <div
      className={`journal-card journal-card-hover ${BG_MAP[tone]} p-5 flex flex-col gap-3 min-w-0 group ${className}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div
          className={`w-10 h-10 rounded-full border flex items-center justify-center shrink-0 text-forest transition-transform duration-150 group-hover:scale-105 ${ICON_BG_MAP[tone]}`}
          aria-hidden="true"
        >
          {icon}
        </div>
        {badge}
      </div>

      <div className="min-w-0">
        <p className="text-[13px] font-semibold text-forest-muted leading-snug">{label}</p>
        <div className="flex items-baseline gap-1.5 mt-1 flex-wrap">
          <span className="font-heading font-semibold text-[26px] sm:text-[28px] leading-tight text-forest tabular-nums">
            <span aria-hidden="true">{shownValue}</span>
            <span className="sr-only">{value}</span>
          </span>
          {unit && (
            <span className="text-[13px] font-semibold text-forest-muted">{unit}</span>
          )}
        </div>
      </div>

      {sourceNote && (
        <p className="text-[12px] text-forest-muted leading-snug border-t border-line/70 pt-2 mt-auto">
          {sourceNote}
        </p>
      )}
    </div>
  );
}
