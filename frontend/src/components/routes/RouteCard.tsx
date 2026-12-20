import { Link } from 'react-router-dom';
import { ArrowRight, Check, Clock, MapPin, Route as RouteIcon } from 'lucide-react';
import type { RouteItem } from '../../api/types';
import { getRouteImage } from '../../assets/images';
import { formatDurationHours, formatKm } from '../../utils/format';

interface RouteCardProps {
  route: RouteItem;
  showCompare?: boolean;
  isCompared?: boolean;
  compareDisabled?: boolean;
  onToggleCompare?: (routeId: string) => void;
  /** True while this route is hovered on the map (or the card itself). */
  isLinked?: boolean;
  /** Plays a short pulse when the route was picked on the map. */
  isFlashing?: boolean;
  onHoverChange?: (routeId: string | null) => void;
}

export function RouteCard({
  route,
  showCompare = false,
  isCompared = false,
  compareDisabled = false,
  onToggleCompare,
  isLinked = false,
  isFlashing = false,
  onHoverChange,
}: RouteCardProps) {
  const image = getRouteImage(route.route_id);

  return (
    <article
      id={`route-card-${route.route_id}`}
      onMouseEnter={() => onHoverChange?.(route.route_id)}
      onMouseLeave={() => onHoverChange?.(null)}
      className={`journal-card journal-card-hover bg-card overflow-hidden flex flex-col relative group scroll-mt-6 ${
        isLinked ? 'ra-card-linked' : ''
      } ${isFlashing ? 'ra-card-flash' : ''}`}
    >
      <div className="relative h-44 sm:h-48 overflow-hidden bg-ivory">
        <img
          src={image.src}
          alt={image.alt}
          loading="lazy"
          className="w-full h-full object-cover block transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          style={{ objectPosition: image.objectPosition }}
        />
        <span className="absolute top-3 left-3 rounded-full bg-card border border-line px-2.5 py-0.5 text-[12px] font-semibold text-forest tabular-nums">
          {route.route_id}
        </span>
      </div>

      <div className="p-5 flex-1 flex flex-col gap-3">
        <div>
          <h3 className="font-heading text-[18px] font-semibold text-forest leading-snug">
            {route.route_name}
          </h3>
          <div className="flex items-center gap-1.5 text-[13px] text-forest-muted mt-1.5 flex-wrap">
            <MapPin className="w-3.5 h-3.5 text-sage-600 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="font-semibold text-forest">{route.origin_name}</span>
            <span
              className="flex-1 min-w-[18px] max-w-[36px] border-t-2 border-dotted border-sage"
              aria-hidden="true"
            />
            <span className="font-semibold text-forest">{route.destination_name}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mt-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-100 border border-sage px-3 py-1 text-[12px] font-semibold text-forest tabular-nums">
            <RouteIcon className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            {formatKm(route.distance_km)}
          </span>
          <span
            className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 border border-sky px-3 py-1 text-[12px] font-semibold text-forest tabular-nums"
            title="Estimated driving-car duration from OpenRouteService (not live traffic)"
          >
            <Clock className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            Estimated duration: {formatDurationHours(route.estimated_duration_hours)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 pt-3 mt-auto border-t border-line/70">
          {showCompare && onToggleCompare ? (
            <button
              type="button"
              onClick={() => onToggleCompare(route.route_id)}
              disabled={compareDisabled && !isCompared}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                isCompared
                  ? 'bg-sage border-sage-600 text-forest'
                  : 'bg-ivory border-line text-forest hover:bg-sage-100'
              }`}
              aria-pressed={isCompared}
            >
              {isCompared && <Check className="w-3.5 h-3.5" strokeWidth={2.2} aria-hidden="true" />}
              {isCompared ? 'Selected' : 'Compare'}
            </button>
          ) : (
            <span className="text-[12px] text-forest-muted">{route.routing_profile}</span>
          )}

          <Link
            to={`/routes/${encodeURIComponent(route.route_id)}`}
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-forest hover:text-sage-600 transition-colors"
          >
            View details
            <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
