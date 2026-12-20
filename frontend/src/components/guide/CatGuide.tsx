import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, PawPrint, X } from 'lucide-react';

/**
 * Mochi, the RouteAware cat guide.
 * A small pastel cat that sits in the corner, blinks, swishes its tail, follows
 * the cursor with its eyes, strolls a little now and then, and gives
 * page-by-page tips in a speech bubble. Tips explain how to use the app; they
 * never state data values. Hidden state is remembered per browser.
 */

interface Tip {
  text: string;
  /** Optional quick action shown under the tip. */
  action?: { label: string; to: string };
}

const TIPS: Record<string, Tip[]> = {
  '/': [
    { text: "Hi, I'm Mochi! I'll show you around RouteAware. Click me any time for a tip." },
    { text: 'The Dashboard has the big picture: routes, weather and road-condition reports in one place.', action: { label: 'Open Dashboard', to: '/dashboard' } },
    { text: 'Want to explore the mountain roads? The Routes page has a map you can play with.', action: { label: 'Explore Routes', to: '/routes' } },
    { text: 'Everything here is historical or simulated data for study, not live travel advice. Stay safe out there!' },
  ],
  '/dashboard': [
    { text: 'Use the filter pills at the top to narrow everything down by route, place, year, month or season.' },
    { text: 'Click a corridor on the map or a bar in Route Distance Comparison to filter the whole dashboard. Click it again to clear it.' },
    { text: 'Charts have little toggles, like Distance vs Duration. Try the "Data table" button to see the raw numbers.' },
    { text: 'Filters live in the web address, so you can copy the link and share exactly what you see.' },
  ],
  '/routes': [
    { text: 'Hover a route card and its line glows on the map. Hover a line and its card lights up!' },
    { text: 'Click a line on the map to jump to its card. Switch map styles (Pastel, Standard, Terrain) in the top right corner.' },
    { text: 'Press "Compare" on two to four cards and I\'ll slide you down to a side-by-side comparison.' },
    { text: 'Click the map once to turn on scroll-wheel zoom. The ⤢ button opens it full screen.' },
  ],
  '/routes/:id': [
    { text: 'This is one corridor up close: distance, estimated duration, weather at both ends and recorded events.' },
    { text: 'The map zooms right in on this route. Use the target button to re-centre it.' },
    { text: 'Want to see the others too?', action: { label: 'Back to all routes', to: '/routes' } },
  ],
  '/weather': [
    { text: 'Here are five years of daily weather. Switch Monthly or Yearly on the temperature chart.' },
    { text: 'Hover a square in the precipitation heatmap to see that month\'s value. Darker blue means wetter.' },
    { text: 'Filter by location or season at the top to compare valley towns with the high passes.' },
  ],
  '/road-conditions': [
    { text: 'These road-condition events are synthetic test data, kept separate from weather on purpose.' },
    { text: 'Click a bar (location, month or category) to filter the whole page. Click it again to undo.' },
    { text: 'Scroll down to the Event Log to sort and page through individual events.' },
  ],
  '/analytics': [
    { text: 'These are the four pages of the Power BI report. Pick one from the numbered tabs.' },
    { text: '"Built-in report" draws the Power BI visuals live from your data. Click bars or dots to slice.' },
    { text: 'Exported the report as a PDF from Power BI Desktop? Put it in frontend/public/powerbi and choose "Exported PDF / image".' },
  ],
  '/about': [
    { text: 'This page explains where the data comes from and how the warehouse is built.' },
    { text: 'Photo credits and the methodology are here too. Handy for your report!' },
  ],
};

const FALLBACK: Tip[] = [
  { text: "Hmm, I don't know this path. Let's go somewhere cosy.", action: { label: 'Go home', to: '/' } },
];

const HIDDEN_KEY = 'routeaware.catGuide.hidden';
const SEEN_KEY = 'routeaware.catGuide.seen';

function tipsFor(pathname: string): { key: string; tips: Tip[] } {
  if (TIPS[pathname]) return { key: pathname, tips: TIPS[pathname] };
  if (/^\/routes\/[^/]+$/.test(pathname)) return { key: '/routes/:id', tips: TIPS['/routes/:id'] };
  return { key: 'fallback', tips: FALLBACK };
}

function readFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function writeFlag(key: string, on: boolean) {
  try {
    if (on) window.localStorage.setItem(key, '1');
    else window.localStorage.removeItem(key);
  } catch {
    /* storage unavailable */
  }
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/* ----------------------------------------------------------------- the cat */

function CatSvg({ look, blinking, happy, walking }: { look: { x: number; y: number }; blinking: boolean; happy: boolean; walking: boolean }) {
  const ex = look.x * 2.2;
  const ey = look.y * 1.8;
  return (
    <svg viewBox="0 0 120 110" className="w-full h-full overflow-visible" aria-hidden="true">
      {/* soft shadow */}
      <ellipse cx="58" cy="104" rx="34" ry="5" fill="rgba(36,61,47,0.10)" />
      {/* tail */}
      <g className="ra-cat-tail">
        <path d="M86 88 C108 86 112 64 100 52" fill="none" stroke="#F3C7B8" strokeWidth="9" strokeLinecap="round" />
        <path d="M100 52 C97 47 96 46 99 43" fill="none" stroke="#E9A99A" strokeWidth="9" strokeLinecap="round" />
      </g>
      {/* body */}
      <g className={walking ? 'ra-cat-walk' : 'ra-cat-breathe'}>
        <ellipse cx="58" cy="80" rx="32" ry="24" fill="#FBE3D8" stroke="#E9B8A8" strokeWidth="2" />
        <ellipse cx="58" cy="86" rx="17" ry="13" fill="#FFF6EE" />
        {/* paws */}
        <ellipse className={walking ? 'ra-cat-paw-a' : ''} cx="44" cy="101" rx="8" ry="5" fill="#FFF6EE" stroke="#E9B8A8" strokeWidth="2" />
        <ellipse className={walking ? 'ra-cat-paw-b' : ''} cx="72" cy="101" rx="8" ry="5" fill="#FFF6EE" stroke="#E9B8A8" strokeWidth="2" />
        {/* scarf in RouteAware sage */}
        <path d="M34 62 Q58 74 82 62 L80 70 Q58 81 36 70 Z" fill="#9AB595" stroke="#5B7F62" strokeWidth="1.5" />
        <path d="M70 70 L76 84 L67 81 Z" fill="#9AB595" stroke="#5B7F62" strokeWidth="1.5" />
      </g>
      {/* head */}
      <g className="ra-cat-head">
        {/* ears */}
        <path d="M30 30 L26 6 L48 20 Z" fill="#FBE3D8" stroke="#E9B8A8" strokeWidth="2" strokeLinejoin="round" />
        <path d="M86 30 L90 6 L68 20 Z" fill="#FBE3D8" stroke="#E9B8A8" strokeWidth="2" strokeLinejoin="round" />
        <path d="M32 24 L30 12 L42 20 Z" fill="#F2B8B8" />
        <path d="M84 24 L86 12 L74 20 Z" fill="#F2B8B8" />
        <ellipse cx="58" cy="40" rx="33" ry="27" fill="#FBE3D8" stroke="#E9B8A8" strokeWidth="2" />
        {/* forehead stripes */}
        <path d="M52 16 Q54 22 53 26 M58 15 L58 25 M64 16 Q62 22 63 26" stroke="#E9A99A" strokeWidth="2" strokeLinecap="round" fill="none" />
        {/* eyes */}
        {blinking || happy ? (
          <>
            <path d={`M${41 + ex} ${41 + ey} q6 ${happy ? -6 : 3} 12 0`} stroke="#243D2F" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            <path d={`M${63 + ex} ${41 + ey} q6 ${happy ? -6 : 3} 12 0`} stroke="#243D2F" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx={47 + ex} cy={41 + ey} rx="5.2" ry="6.2" fill="#243D2F" />
            <ellipse cx={69 + ex} cy={41 + ey} rx="5.2" ry="6.2" fill="#243D2F" />
            <circle cx={49 + ex} cy={38.5 + ey} r="1.9" fill="#fff" />
            <circle cx={71 + ex} cy={38.5 + ey} r="1.9" fill="#fff" />
          </>
        )}
        {/* blush */}
        <ellipse cx="38" cy="51" rx="6" ry="3.5" fill="#F2B8B8" opacity="0.8" />
        <ellipse cx="78" cy="51" rx="6" ry="3.5" fill="#F2B8B8" opacity="0.8" />
        {/* nose + mouth */}
        <path d="M55.5 48 L60.5 48 L58 51 Z" fill="#CE7682" />
        <path d="M58 51 q-3 4 -6 2 M58 51 q3 4 6 2" stroke="#243D2F" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        {/* whiskers */}
        <path d="M30 47 L18 45 M30 51 L18 53 M86 47 L98 45 M86 51 L98 53" stroke="#C9A89C" strokeWidth="1.4" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/* --------------------------------------------------------------- component */

export function CatGuide() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { key, tips } = useMemo(() => tipsFor(pathname), [pathname]);

  const [hidden, setHidden] = useState(() => readFlag(HIDDEN_KEY));
  const [open, setOpen] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const [blinking, setBlinking] = useState(false);
  const [happy, setHappy] = useState(false);
  const [walking, setWalking] = useState(false);
  const [offset, setOffset] = useState(0); // px to the left of the home corner
  const [facingLeft, setFacingLeft] = useState(true);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const catRef = useRef<HTMLButtonElement>(null);
  const reduce = useMemo(prefersReducedMotion, []);

  // New page: start from its first tip, and pop up once on the very first visit.
  useEffect(() => {
    setTipIndex(0);
    if (!hidden && !readFlag(SEEN_KEY)) {
      const t = window.setTimeout(() => {
        writeFlag(SEEN_KEY, true);
        setOpen(true);
      }, 1200);
      return () => window.clearTimeout(t);
    }
  }, [key, hidden]);

  // Blinking.
  useEffect(() => {
    if (hidden || reduce) return;
    let t: number;
    const loop = () => {
      t = window.setTimeout(() => {
        setBlinking(true);
        window.setTimeout(() => setBlinking(false), 160);
        loop();
      }, 2600 + Math.random() * 3200);
    };
    loop();
    return () => window.clearTimeout(t);
  }, [hidden, reduce]);

  // Eyes follow the pointer.
  useEffect(() => {
    if (hidden || reduce) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = catRef.current?.getBoundingClientRect();
        if (!r) return;
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height * 0.35);
        const len = Math.hypot(dx, dy) || 1;
        setLook({ x: dx / len, y: dy / len });
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(frame);
    };
  }, [hidden, reduce]);

  // Now and then, take a little stroll along the bottom of the screen (not while talking).
  useEffect(() => {
    if (hidden || reduce || open) return;
    let t: number;
    const stroll = () => {
      t = window.setTimeout(() => {
        const maxTravel = Math.max(0, Math.min(360, window.innerWidth - 420));
        setOffset((cur) => {
          const target = cur > 20 ? 0 : Math.round(80 + Math.random() * maxTravel);
          setFacingLeft(target > cur);
          return target;
        });
        setWalking(true);
        window.setTimeout(() => setWalking(false), 2600);
        stroll();
      }, 14000 + Math.random() * 12000);
    };
    stroll();
    return () => window.clearTimeout(t);
  }, [hidden, reduce, open]);

  // Go home to the corner when opening the bubble.
  useEffect(() => {
    if (open) {
      setFacingLeft(false);
      setOffset(0);
    }
  }, [open]);

  // Escape closes the bubble.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const purr = useCallback(() => {
    setHappy(true);
    window.setTimeout(() => setHappy(false), 900);
  }, []);

  const onCatClick = () => {
    purr();
    setOpen((o) => !o);
  };

  const hide = () => {
    setOpen(false);
    setHidden(true);
    writeFlag(HIDDEN_KEY, true);
  };

  const show = () => {
    setHidden(false);
    writeFlag(HIDDEN_KEY, false);
    setOpen(true);
  };

  if (hidden) {
    return (
      <button
        type="button"
        onClick={show}
        className="fixed z-40 right-4 bottom-24 lg:bottom-5 w-10 h-10 rounded-full bg-card border border-line shadow-soft flex items-center justify-center text-blush-600 hover:bg-blush-100 transition-colors cursor-pointer"
        title="Bring back Mochi the guide cat"
        aria-label="Show the guide cat"
      >
        <PawPrint className="w-5 h-5" strokeWidth={1.75} />
      </button>
    );
  }

  const tip = tips[Math.min(tipIndex, tips.length - 1)];

  return (
    <div
      className="fixed z-40 right-3 sm:right-5 bottom-20 lg:bottom-4 flex flex-col items-end pointer-events-none"
      style={{ transform: `translateX(${-offset}px)`, transition: reduce ? undefined : 'transform 2.6s ease-in-out' }}
    >
      {open && (
        <div
          role="dialog"
          aria-label="Mochi's tip"
          className="pointer-events-auto ra-cat-bubble mb-2 mr-2 w-[min(320px,calc(100vw-2rem))] rounded-[20px] bg-card border border-line shadow-soft p-4 relative"
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full text-forest-muted hover:text-forest hover:bg-ivory flex items-center justify-center cursor-pointer"
            aria-label="Close tip"
          >
            <X className="w-4 h-4" strokeWidth={1.75} />
          </button>
          <p className="font-accent text-[20px] leading-none text-blush-600 mb-1.5">Mochi says…</p>
          <p className="text-[14px] text-forest leading-relaxed pr-4" aria-live="polite">
            {tip.text}
          </p>
          {tip.action && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate(tip.action!.to);
              }}
              className="mt-3 btn-pill btn-sage text-[13px] py-1.5 px-3.5"
            >
              {tip.action.label}
            </button>
          )}
          <div className="mt-3 pt-2.5 border-t border-line/70 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setTipIndex((i) => (i - 1 + tips.length) % tips.length)}
                className="w-7 h-7 rounded-full border border-line bg-ivory hover:bg-sage-100 flex items-center justify-center cursor-pointer"
                aria-label="Previous tip"
              >
                <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
              </button>
              <span className="text-[12px] text-forest-muted tabular-nums px-1">
                {tipIndex + 1} / {tips.length}
              </span>
              <button
                type="button"
                onClick={() => {
                  purr();
                  setTipIndex((i) => (i + 1) % tips.length);
                }}
                className="w-7 h-7 rounded-full border border-line bg-ivory hover:bg-sage-100 flex items-center justify-center cursor-pointer"
                aria-label="Next tip"
              >
                <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
            <button
              type="button"
              onClick={hide}
              className="text-[12px] font-semibold text-forest-muted hover:text-forest underline underline-offset-4 cursor-pointer"
            >
              Hide Mochi
            </button>
          </div>
          {/* bubble tail */}
          <span className="absolute -bottom-2 right-12 w-4 h-4 bg-card border-r border-b border-line rotate-45" aria-hidden="true" />
        </div>
      )}

      <button
        ref={catRef}
        type="button"
        onClick={onCatClick}
        className={`pointer-events-auto relative w-[92px] h-[84px] cursor-pointer ra-cat ${open ? '' : 'ra-cat-idle'}`}
        style={{ transform: facingLeft && walking ? 'scaleX(-1)' : undefined }}
        aria-label={open ? 'Close Mochi the guide cat' : 'Ask Mochi the guide cat for a tip'}
        aria-expanded={open}
        title="Mochi, your RouteAware guide"
      >
        {!open && (
          <span className="ra-cat-hint absolute -top-3 -left-2 rounded-full bg-blush-100 border border-blush px-2 py-0.5 text-[11px] font-semibold text-forest whitespace-nowrap" style={{ transform: facingLeft && walking ? 'scaleX(-1)' : undefined }}>
            tips!
          </span>
        )}
        <CatSvg look={facingLeft && walking ? { x: -look.x, y: look.y } : look} blinking={blinking} happy={happy} walking={walking} />
      </button>
    </div>
  );
}
