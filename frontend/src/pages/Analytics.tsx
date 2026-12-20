import { useRef, type KeyboardEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageShell } from '../components/layout/PageShell';
import { PowerBIReportCard, type ReportView } from '../components/powerbi/PowerBIReportCard';
import { POWERBI_REPORTS } from '../utils/constants';

export default function Analytics() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const requested = searchParams.get('page');
  const activeIndex = Math.max(0, POWERBI_REPORTS.findIndex((r) => r.key === requested));
  const activeReport = POWERBI_REPORTS[activeIndex];
  const view: ReportView = searchParams.get('view') === 'export' ? 'export' : 'built-in';

  const setParam = (key: string, value: string) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set(key, value);
        return next;
      },
      { replace: true },
    );

  const onTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const n = POWERBI_REPORTS.length;
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight') nextIndex = (index + 1) % n;
    if (e.key === 'ArrowLeft') nextIndex = (index - 1 + n) % n;
    if (e.key === 'Home') nextIndex = 0;
    if (e.key === 'End') nextIndex = n - 1;
    if (nextIndex === null) return;
    e.preventDefault();
    setParam('page', POWERBI_REPORTS[nextIndex].key);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <PageShell
      greeting="companion business intelligence"
      title="Power BI Analytics"
      subtitle="All four pages of the RouteAware Power BI report (project.pbix), as an interactive built-in report or as a PDF/image exported from Power BI Desktop."
      topBarContent={
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Power BI report pages">
          {POWERBI_REPORTS.map((report, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={report.key}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                id={`pbi-tab-${report.key}`}
                aria-selected={isActive}
                aria-controls="pbi-panel"
                tabIndex={isActive ? 0 : -1}
                onClick={() => setParam('page', report.key)}
                onKeyDown={(e) => onTabKeyDown(e, index)}
                className={`rounded-full border px-4 py-2 text-[13px] font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-sage border-sage-600 text-forest shadow-soft'
                    : 'bg-card border-line text-forest-muted hover:bg-ivory hover:text-forest hover:-translate-y-0.5'
                }`}
              >
                <span className="tabular-nums mr-1.5 opacity-70">{index + 1}</span>
                {report.title}
              </button>
            );
          })}
        </div>
      }
    >
      <div id="pbi-panel" role="tabpanel" aria-labelledby={`pbi-tab-${activeReport.key}`}>
        <PowerBIReportCard
          key={activeReport.key}
          report={activeReport}
          view={view}
          onViewChange={(v) => setParam('view', v)}
          pageNumber={activeIndex + 1}
        />
      </div>
    </PageShell>
  );
}
