import type { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { Footer } from './Footer';
import { DisclaimerChip } from '../ui/DisclaimerChip';

interface PageShellProps {
  title: string;
  greeting?: string;
  subtitle?: string;
  topBarContent?: ReactNode;
  children: ReactNode;
}

export function PageShell({
  title,
  greeting,
  subtitle,
  topBarContent,
  children,
}: PageShellProps) {
  return (
    <div className="min-h-screen bg-cream flex flex-col">
      <Sidebar />
      <div className="lg:pl-[248px] flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        <header className="border-b border-line bg-ivory">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-5 sm:py-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                {greeting && (
                  <p className="font-accent text-[22px] text-forest-muted leading-none mb-0.5">
                    {greeting}
                  </p>
                )}
                <h1 className="font-heading text-[30px] sm:text-[36px] font-semibold text-forest leading-tight">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-[14px] text-forest-muted mt-1 leading-relaxed max-w-2xl">
                    {subtitle}
                  </p>
                )}
              </div>
              <DisclaimerChip className="self-start sm:self-center shrink-0" />
            </div>
            {topBarContent && <div className="pt-1">{topBarContent}</div>}
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-5 sm:px-8 py-7 sm:py-8 space-y-7">
          {children}
        </main>

        <Footer />
      </div>
    </div>
  );
}
