import { Mountain, Leaf, Send } from 'lucide-react';
import type { ReactNode } from 'react';

interface SectionHeadingProps {
  kicker?: string;
  title: string;
  subtitle?: string;
  doodle?: 'mountain' | 'leaf' | 'plane' | 'none';
  action?: ReactNode;
  as?: 'h1' | 'h2' | 'h3';
}

export function SectionHeading({
  kicker,
  title,
  subtitle,
  doodle = 'mountain',
  action,
  as = 'h2',
}: SectionHeadingProps) {
  const HeadingTag = as;
  const headingClass =
    as === 'h1'
      ? 'text-[30px] sm:text-[36px] font-semibold leading-tight'
      : as === 'h2'
        ? 'text-[22px] sm:text-[24px] font-semibold leading-snug'
        : 'text-[18px] font-semibold leading-snug';

  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
      <div>
        {kicker && (
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="font-accent text-[21px] text-forest-muted leading-none">{kicker}</span>
            {doodle === 'mountain' && (
              <Mountain className="w-4 h-4 text-sage-600" strokeWidth={1.75} aria-hidden="true" />
            )}
            {doodle === 'leaf' && (
              <Leaf className="w-4 h-4 text-sage-600" strokeWidth={1.75} aria-hidden="true" />
            )}
            {doodle === 'plane' && (
              <Send className="w-3.5 h-3.5 text-sky-600" strokeWidth={1.75} aria-hidden="true" />
            )}
          </div>
        )}
        <HeadingTag className={`font-heading text-forest ${headingClass}`}>{title}</HeadingTag>
        {subtitle && (
          <p className="text-[14px] text-forest-muted mt-1 max-w-2xl leading-relaxed">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
