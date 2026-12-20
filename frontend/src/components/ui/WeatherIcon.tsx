/**
 * Cute, rounded pastel-filled weather glyphs (SRD Design System p. 5).
 * Always rendered alongside a text label (colour/icon never sole carrier of meaning).
 */
export type WeatherGlyphKind = 'sun' | 'temp' | 'rain' | 'snow' | 'wind' | 'cloud' | 'barrier';

interface WeatherIconProps {
  kind: WeatherGlyphKind;
  size?: number;
  className?: string;
}

export function WeatherIcon({ kind, size = 22, className = '' }: WeatherIconProps) {
  const shared = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    className,
    'aria-hidden': true as const,
  };

  switch (kind) {
    case 'temp':
      return (
        <svg {...shared}>
          <rect x="9.5" y="3" width="5" height="12" rx="2.5" fill="var(--blush)" stroke="var(--forest)" strokeWidth="1.6" />
          <circle cx="12" cy="17" r="4" fill="var(--chart-blush)" stroke="var(--forest)" strokeWidth="1.6" />
          <line x1="12" y1="9" x2="12" y2="16" stroke="var(--forest)" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'rain':
      return (
        <svg {...shared}>
          <path
            d="M7 14h10a3.5 3.5 0 0 0 .4-6.98A4.8 4.8 0 0 0 8.1 6.2 3.8 3.8 0 0 0 7 14Z"
            fill="var(--sky-100)"
            stroke="var(--forest)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M9 17l-1 2.5M12.5 17l-1 2.5M16 17l-1 2.5"
            stroke="var(--chart-sky)"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'snow':
      return (
        <svg {...shared}>
          <path
            d="M7 14h10a3.5 3.5 0 0 0 .4-6.98A4.8 4.8 0 0 0 8.1 6.2 3.8 3.8 0 0 0 7 14Z"
            fill="var(--lavender-100)"
            stroke="var(--forest)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="9" cy="18" r="1.4" fill="var(--chart-lavender)" />
          <circle cx="12.5" cy="19.8" r="1.4" fill="var(--chart-lavender)" />
          <circle cx="16" cy="18" r="1.4" fill="var(--chart-lavender)" />
        </svg>
      );
    case 'wind':
      return (
        <svg {...shared}>
          <path
            d="M4 9h10.5a2.2 2.2 0 1 0-2.1-2.8"
            stroke="var(--chart-sage)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M4 13.5h13.5a2.5 2.5 0 1 1-2.4 3.2"
            stroke="var(--forest)"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <path d="M4 18h6.5" stroke="var(--sage-600)" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case 'sun':
      return (
        <svg {...shared}>
          <circle cx="12" cy="12" r="4.5" fill="var(--blush)" stroke="var(--forest)" strokeWidth="1.6" />
          <path
            d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6L18 18M18 6l-1.4 1.4M7.4 16.6L6 18"
            stroke="var(--forest)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'barrier':
      return (
        <svg {...shared}>
          <path
            d="M6.5 19L10.3 6.5a1.8 1.8 0 0 1 3.4 0L17.5 19"
            fill="var(--danger-soft)"
            stroke="var(--forest)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M8.6 13h6.8M4.5 19h15" stroke="var(--forest)" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg {...shared}>
          <path
            d="M6.5 17h11a3.5 3.5 0 0 0 .4-6.98A5 5 0 0 0 8.2 8.9 3.8 3.8 0 0 0 6.5 17Z"
            fill="var(--ivory)"
            stroke="var(--forest)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}
