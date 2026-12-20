import { Download, FileText, ImageOff } from 'lucide-react';
import type { PowerBIReportMeta } from '../../utils/constants';

/**
 * Shows a snapshot exported from Power BI Desktop (no Power BI Service needed).
 * Files are read from frontend/public/powerbi/ (listed at dev/build time by a small
 * Vite plugin, see vite.config.ts), so any file name works:
 *   • any .pdf (File → Export → Export to PDF); a file named routeaware-report.pdf wins if there are several
 *   • optional page images named after the page key (route-overview.png) or number (1.png, page2.png)
 * The PDF opens at the page that matches the selected tab.
 */
import exportFiles from 'virtual:powerbi-exports';

const BASE = `${import.meta.env.BASE_URL}powerbi/`;
const urlFor = (file: string) => `${BASE}${encodeURIComponent(file)}`;

function findPdf(files: string[]): string | null {
  const pdfs = files.filter((f) => f.toLowerCase().endsWith('.pdf'));
  if (pdfs.length === 0) return null;
  return pdfs.find((f) => f.toLowerCase() === 'routeaware-report.pdf') ?? pdfs[0];
}

function findImage(files: string[], key: string, pageNumber: number): string | null {
  const images = files.filter((f) => /\.(png|jpe?g|webp)$/i.test(f));
  const stem = (f: string) => f.replace(/\.[^.]+$/, '').toLowerCase().trim();
  return (
    images.find((f) => stem(f).includes(key)) ??
    images.find((f) => new RegExp(`^(page[\\s_-]*)?0*${pageNumber}$`).test(stem(f))) ??
    null
  );
}

export function ExportedReport({ report, pageNumber }: { report: PowerBIReportMeta; pageNumber: number }) {
  const pdfFile = findPdf(exportFiles);
  const imageFile = findImage(exportFiles, report.key, pageNumber);
  const image = imageFile ? urlFor(imageFile) : 'missing';
  const pdf = pdfFile ? urlFor(pdfFile) : 'missing';

  if (image !== 'missing') {
    return (
      <figure className="space-y-2">
        <a href={image} target="_blank" rel="noopener noreferrer" className="block rounded-[16px] overflow-hidden border border-line bg-ivory">
          <img src={image} alt={`Power BI export: ${report.title}`} className="w-full h-auto block" />
        </a>
        <figcaption className="text-[12px] text-forest-muted">
          Snapshot exported from Power BI Desktop (static image). Click to open full size.
        </figcaption>
      </figure>
    );
  }

  if (pdf !== 'missing') {
    const src = `${pdf}#page=${pageNumber}&view=FitH`;
    return (
      <div className="space-y-2">
        <object
          key={src}
          data={src}
          type="application/pdf"
          className="w-full aspect-[16/10] rounded-[16px] border border-line bg-ivory"
          aria-label={`Power BI PDF export, page ${pageNumber}: ${report.title}`}
        >
          <p className="p-6 text-[14px] text-forest">
            Your browser can&apos;t show PDFs inline.{' '}
            <a href={pdf} className="font-semibold underline underline-offset-2">
              Open the PDF
            </a>
            .
          </p>
        </object>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-forest-muted">
          <span>
            {pdfFile} (exported from Power BI Desktop), opened at page {pageNumber}. If it shows a different page,
            scroll inside the PDF.
          </span>
          <a href={pdf} download className="inline-flex items-center gap-1 font-semibold text-forest underline underline-offset-4">
            <Download className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            Download PDF
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[18px] border-2 border-dashed border-line bg-ivory p-6 sm:p-9 flex flex-col items-center gap-4 text-center">
      <div className="w-14 h-14 rounded-full bg-cream border border-line flex items-center justify-center text-sage-600" aria-hidden="true">
        <ImageOff className="w-7 h-7" strokeWidth={1.6} />
      </div>
      <h3 className="font-heading text-[20px] font-semibold text-forest">No exported snapshot yet</h3>
      <p className="max-w-xl text-[14px] text-forest-muted leading-relaxed">
        This works without Power BI Service or Publish to web. In <strong className="text-forest">Power BI Desktop</strong>{' '}
        open <code className="px-1.5 py-0.5 rounded bg-cream border border-line text-forest">project.pbix</code>, choose{' '}
        <strong className="text-forest">File → Export → Export to PDF</strong>, and save it in this folder:
      </p>
      <code className="rounded-full bg-card border border-line px-4 py-1.5 text-[13px] text-forest">
        frontend/public/powerbi/
      </code>
      <p className="max-w-xl text-[13px] text-forest-muted leading-relaxed">
        Any PDF name works. You can also save a screenshot of this page as <code>{report.key}.png</code> or{' '}
        <code>{pageNumber}.png</code> in the same folder. The page updates by itself when the file appears (if not,
        stop <code>npm run dev</code> with Ctrl + C and start it again).
      </p>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-cream border border-line px-3 py-1 text-[12px] text-forest-muted">
        <FileText className="w-3.5 h-3.5 text-sage-600" strokeWidth={1.75} aria-hidden="true" />
        Page order in the PDF: 1 Route Overview · 2 Weather · 3 Road Disruption · 4 Integrated
      </span>
    </div>
  );
}
