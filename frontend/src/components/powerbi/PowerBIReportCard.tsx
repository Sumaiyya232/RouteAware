import { BarChart3, CheckCircle2, FileImage, Filter, LayoutGrid, Sparkles } from 'lucide-react';
import type { PowerBIReportMeta } from '../../utils/constants';
import { Pill } from '../ui/Pill';
import { BuiltInReport } from './BuiltInReport';
import { ExportedReport } from './ExportedReport';

export type ReportView = 'built-in' | 'export';

const VIEW_OPTIONS: { key: ReportView; label: string; icon: typeof Sparkles }[] = [
  { key: 'built-in', label: 'Built-in report', icon: Sparkles },
  { key: 'export', label: 'Exported PDF / image', icon: FileImage },
];

interface PowerBIReportCardProps {
  report: PowerBIReportMeta;
  view: ReportView;
  onViewChange: (view: ReportView) => void;
  /** 1-based page position inside project.pbix (used for the exported PDF). */
  pageNumber: number;
}

function InventoryList({ items, dot }: { items: string[]; dot: string }) {
  return (
    <ul className="space-y-1.5 text-[13px] text-forest">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2">
          <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${dot}`} aria-hidden="true" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function PowerBIReportCard({ report, view, onViewChange, pageNumber }: PowerBIReportCardProps) {
  return (
    <div className="space-y-6 animate-fade-up">
      <div className="journal-card bg-card p-5 sm:p-6 space-y-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h2 className="font-heading text-[22px] font-semibold text-forest">{report.title}</h2>
            {view === 'built-in' ? (
              <Pill tone="sage">
                <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                Live from your warehouse
              </Pill>
            ) : (
              <Pill tone="lavender">Static snapshot from Power BI Desktop</Pill>
            )}
          </div>
          <p className="text-[14px] text-forest-muted leading-relaxed">{report.description}</p>
        </div>

        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-full bg-ivory border border-line p-1"
          role="radiogroup"
          aria-label="How to show this report page"
        >
          {VIEW_OPTIONS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={view === key}
              onClick={() => onViewChange(key)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer border ${
                view === key ? 'bg-sage-100 border-sage text-forest' : 'border-transparent text-forest-muted hover:text-forest'
              }`}
            >
              <Icon className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        {view === 'built-in' ? (
          <p className="text-[13px] text-forest-muted leading-relaxed">
            The same KPIs, visuals and slicers as this page of <code>project.pbix</code>, drawn here from the same
            warehouse data. Click bars or dots to slice.
          </p>
        ) : (
          <ExportedReport report={report} pageNumber={pageNumber} />
        )}
      </div>

      {view === 'built-in' ? (
        <BuiltInReport report={report} />
      ) : (
        /* KPI / Visual / Slicer inventory of this PBIX page */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="journal-card journal-card-hover bg-sage-100 p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-forest font-heading font-semibold text-[16px]">
              <BarChart3 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              KPIs on this page
            </div>
            <InventoryList items={report.kpis} dot="bg-sage-600" />
          </div>
          <div className="journal-card journal-card-hover bg-sky-100 p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-forest font-heading font-semibold text-[16px]">
              <LayoutGrid className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              Visuals
            </div>
            <InventoryList items={report.visuals} dot="bg-sky-600" />
          </div>
          <div className="journal-card journal-card-hover bg-blush-100 p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-forest font-heading font-semibold text-[16px]">
              <Filter className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              Slicers &amp; Filters
            </div>
            <InventoryList items={report.slicers} dot="bg-blush-600" />
          </div>
        </div>
      )}
    </div>
  );
}
