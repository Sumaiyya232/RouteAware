import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  CloudSun,
  Compass,
  Construction,
  Home,
  LayoutDashboard,
  Mountain,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: false },
  { to: '/routes', label: 'Routes', icon: Compass, end: false },
  { to: '/weather', label: 'Weather', icon: CloudSun, end: false },
  { to: '/road-conditions', label: 'Conditions', icon: Construction, end: false },
  { to: '/analytics', label: 'Power BI', icon: BarChart3, end: false },
  { to: '/about', label: 'About', icon: BookOpen, end: false },
];

export function Sidebar() {
  return (
    <>
      {/* Desktop Ivory Sidebar */}
      <aside
        className="hidden lg:flex flex-col fixed inset-y-0 left-0 w-[248px] bg-ivory border-r border-line px-4 py-6 z-20"
        aria-label="Primary navigation"
      >
        <NavLink to="/" className="flex items-center gap-2.5 px-3 mb-7 group">
          <span
            className="w-9 h-9 rounded-full bg-sage-100 border border-sage flex items-center justify-center text-forest shrink-0 transition-transform group-hover:scale-105"
            aria-hidden="true"
          >
            <Mountain className="w-5 h-5" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <span className="font-heading font-semibold text-[21px] text-forest block leading-none">
              RouteAware
            </span>
            <span className="font-accent text-[16px] text-forest-muted block leading-tight">
              northern journal
            </span>
          </div>
        </NavLink>

        <nav className="flex flex-col gap-1.5 flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-full px-4 py-2.5 text-[14px] font-semibold transition-all duration-150 ${
                    isActive
                      ? 'bg-sage-100 text-forest border border-sage shadow-xs'
                      : 'text-forest-muted hover:bg-cream hover:text-forest hover:border-line border border-transparent'
                  }`
                }
              >
                <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-6 rounded-[18px] bg-cream border border-line p-3.5 text-[12px] text-forest-muted leading-relaxed">
          <p className="font-semibold text-forest mb-1">Academic Prototype</p>
          <p>Historical data for Gilgit, Hunza &amp; the KKH. Not a live travel or safety service.</p>
        </div>
      </aside>

      {/* Mobile / Tablet Bottom Tab Bar */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 bg-ivory/95 backdrop-blur-sm border-t border-line z-30 px-1.5 py-1.5 flex items-center justify-around overflow-x-auto"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-2xl min-w-[48px] text-[11px] font-semibold transition-colors ${
                  isActive ? 'bg-sage-100 text-forest' : 'text-forest-muted'
                }`
              }
            >
              <Icon className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
              <span className="whitespace-nowrap">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </>
  );
}
