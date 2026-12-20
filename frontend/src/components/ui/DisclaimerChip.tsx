import { History } from 'lucide-react';
import { DISCLAIMER_SHORT } from '../../utils/constants';

export function DisclaimerChip({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-sky-100 border border-sky px-3 py-1 text-[12px] font-semibold text-forest whitespace-nowrap ${className}`}
      title="RouteAware shows historical data for analysis and is not a live travel or safety service."
    >
      <History className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{DISCLAIMER_SHORT}</span>
    </span>
  );
}
