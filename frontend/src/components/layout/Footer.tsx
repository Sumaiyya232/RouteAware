import { Link } from 'react-router-dom';
import { DISCLAIMER_FULL } from '../../utils/constants';
import { DisclaimerChip } from '../ui/DisclaimerChip';

export function Footer() {
  return (
    <footer className="mt-14 border-t border-line bg-ivory/70">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-heading font-semibold text-[18px] text-forest">RouteAware</span>
            <DisclaimerChip />
          </div>
          <p className="text-[13px] text-forest-muted leading-relaxed">{DISCLAIMER_FULL}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[13px] font-semibold text-forest-muted">
          <Link to="/about" className="hover:text-forest underline underline-offset-4">
            Methodology
          </Link>
          <Link to="/about#credits" className="hover:text-forest underline underline-offset-4">
            Photo &amp; Team Credits
          </Link>
          <Link to="/analytics" className="hover:text-forest underline underline-offset-4">
            Power BI
          </Link>
        </div>
      </div>
    </footer>
  );
}
