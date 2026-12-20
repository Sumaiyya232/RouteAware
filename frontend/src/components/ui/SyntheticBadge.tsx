import { FlaskConical, ShieldCheck } from 'lucide-react';

interface SyntheticBadgeProps {
  isSynthetic?: boolean;
  label?: string;
}

export function SyntheticBadge({ isSynthetic = true, label }: SyntheticBadgeProps) {
  if (isSynthetic) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-danger-soft-100 border border-danger-soft px-2.5 py-0.5 text-[12px] font-semibold text-forest whitespace-nowrap">
        <FlaskConical className="w-3 h-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>{label ?? 'Synthetic test data'}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-sage-100 border border-sage px-2.5 py-0.5 text-[12px] font-semibold text-forest whitespace-nowrap">
      <ShieldCheck className="w-3 h-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{label ?? 'Verified record'}</span>
    </span>
  );
}
