import { useEffect, useRef, useState } from 'react';

interface HeaderProps {
  onRebuild: () => void;
  isRebuilding: boolean;
  delayCount: number;
  /** delay durations in minutes, used only to print the advisory range */
  delayMinutes?: number[];
}

function FogMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true" focusable="false">
      <path d="M2 5.5h14M4.5 9h11M2 12.5h9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
    </svg>
  );
}

export function Header({ onRebuild, isRebuilding, delayCount, delayMinutes = [] }: HeaderProps) {
  const [stuck, setStuck] = useState(false);
  const sentinel = useRef<HTMLDivElement | null>(null);

  // Presentational only: the bar becomes solid once the page scrolls under it.
  useEffect(() => {
    const el = sentinel.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting), {
      threshold: 0,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const today = new Date()
    .toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
    .toUpperCase();

  const min = delayMinutes.length ? Math.min(...delayMinutes) : 90;
  const max = delayMinutes.length ? Math.max(...delayMinutes) : 180;

  return (
    <>
      <div ref={sentinel} className="bar-sentinel" aria-hidden="true" />
      <header className={`bar${stuck ? ' is-stuck' : ''}`}>
        <div className="bar-inner">
          <div className="bar-brand">
            <h1 className="wordmark">
              <FogMark />
              FogShift
            </h1>
            <span className="bar-divider" aria-hidden="true" />
            <span className="bar-legend font-mono-tabular">Night-shift ops · {today}</span>
          </div>

          <div className="bar-spacer" />

          {delayCount > 0 ? (
            <div role="status" className="advisory advisory--warn">
              <span className="advisory-dot" aria-hidden="true" />
              <span className="advisory-tag">ADVISORY</span>
              <span className="advisory-muted">Winter fog ·</span>
              <span className="advisory-num">
                {delayCount} delayed ({min}–{max}m)
              </span>
            </div>
          ) : (
            <div role="status" className="advisory advisory--ok">
              <span className="advisory-dot advisory-dot--ok" aria-hidden="true" />
              <span className="advisory-tag">NOMINAL</span>
              <span className="advisory-muted font-mono-tabular">0 delays reported</span>
            </div>
          )}

          <button type="button" onClick={onRebuild} disabled={isRebuilding} className="btn-primary">
            Rebuild roster
          </button>
        </div>
      </header>
    </>
  );
}
