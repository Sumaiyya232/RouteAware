import { Link } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';
import { Footer } from '../components/layout/Footer';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-cream flex flex-col">
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="relative max-w-md w-full">
          <div className="washi-tape -top-2.5 left-10 -rotate-3" aria-hidden="true" />
          <div className="journal-card bg-ivory p-8 sm:p-10 text-center space-y-4">
            <div
              className="w-16 h-16 mx-auto rounded-full bg-sage-100 border border-sage flex items-center justify-center text-forest"
              aria-hidden="true"
            >
              <Compass className="w-8 h-8" strokeWidth={1.6} />
            </div>
            <p className="font-accent text-[26px] text-forest-muted leading-none">
              we took a wrong turn
            </p>
            <h1 className="font-heading text-[36px] font-bold text-forest leading-tight">
              Off the beaten path
            </h1>
            <p className="text-[14px] text-forest-muted leading-relaxed">
              The page you’re looking for isn’t on our Northern Pakistan map. Head back home or open the Route Explorer.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link to="/" className="btn-pill btn-sage">
                <Home className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                Back Home
              </Link>
              <Link to="/routes" className="btn-pill btn-cream">
                Explore Routes
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
