import type { ReactNode } from 'react';

interface PillProps {
  children: ReactNode;
  tone?: 'cream' | 'ivory' | 'sage' | 'blush' | 'sky' | 'lavender' | 'danger';
  className?: string;
}

const PILL_TONES: Record<NonNullable<PillProps['tone']>, string> = {
  cream: 'bg-cream text-forest border-line',
  ivory: 'bg-ivory text-forest border-line',
  sage: 'bg-sage-100 text-forest border-sage',
  blush: 'bg-blush-100 text-forest border-blush',
  sky: 'bg-sky-100 text-forest border-sky',
  lavender: 'bg-lavender-100 text-forest border-lavender',
  danger: 'bg-danger-soft text-forest border-danger-soft',
};

export function Pill({ children, tone = 'ivory', className = '' }: PillProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold whitespace-nowrap ${PILL_TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
