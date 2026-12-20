import { useState } from 'react';

/**
 * "Fog horizon": decorative night skyline of a hospital campus, swallowed by
 * layered fog. Pure inline SVG + CSS, local only. Sits behind the command bar.
 * Optional photo slot: /assets/hero-fog.jpg (falls back to the SVG silently).
 */

const W = 1440;
const H = 120;
const G = 96; // ground line

function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type Rect = { x: number; y: number; w: number; h: number };

function buildLayer(seed: number, count: number, minH: number, maxH: number, minW: number, maxW: number, xFrom: number, xTo: number): Rect[] {
  const r = lcg(seed);
  const out: Rect[] = [];
  let x = xFrom;
  for (let i = 0; i < count && x < xTo; i++) {
    const w = Math.round(minW + r() * (maxW - minW));
    const h = Math.round(minH + r() * (maxH - minH));
    out.push({ x, y: G - h, w, h });
    x += w + Math.round(r() * 14);
  }
  return out;
}

// Left third stays low so wordmark + advisory read cleanly
const FAR = [
  ...buildLayer(11, 14, 14, 30, 22, 54, 0, 560),
  ...buildLayer(12, 22, 24, 58, 22, 56, 560, W),
];
const MID = [
  ...buildLayer(21, 10, 10, 22, 30, 70, 20, 520),
  ...buildLayer(22, 12, 24, 50, 34, 70, 560, W),
];

type Win = { x: number; y: number; lit: boolean; tw: number };

function windows(rect: Rect, cols: number, rows: number, seed: number, litRatio: number): Win[] {
  const r = lcg(seed);
  const out: Win[] = [];
  const padX = 10;
  const padY = 10;
  const cw = (rect.w - padX * 2) / cols;
  const rh = (rect.h - padY * 2) / rows;
  for (let c = 0; c < cols; c++) {
    for (let rr = 0; rr < rows; rr++) {
      const lit = r() < litRatio;
      out.push({
        x: rect.x + padX + c * cw + cw / 2 - 2,
        y: rect.y + padY + rr * rh + rh / 2 - 1.5,
        lit,
        tw: lit && r() < 0.14 ? 1 + Math.floor(r() * 3) : 0,
      });
    }
  }
  return out;
}

const TOWER: Rect = { x: 880, y: 20, w: 124, h: G - 20 };
const WING: Rect = { x: 1004, y: 52, w: 92, h: G - 52 };
const BLOCK: Rect = { x: 790, y: 54, w: 90, h: G - 54 };
const TOWER_WIN = windows(TOWER, 7, 8, 5, 0.2);
const WING_WIN = windows(WING, 5, 4, 9, 0.22);
const BLOCK_WIN = windows(BLOCK, 5, 4, 13, 0.16);

export function Horizon() {
  const [photo, setPhoto] = useState(false);

  return (
    <div className="horizon" aria-hidden="true">
      {/* Optional photo slot (decorative, never required) */}
      <img
        className={`horizon-photo${photo ? ' is-loaded' : ''}`}
        src="/assets/hero-fog.jpg"
        alt=""
        aria-hidden="true"
        onLoad={() => setPhoto(true)}
        onError={() => setPhoto(false)}
      />

      {/* Fog layer behind the skyline */}
      <svg className="fog fog--far" width="100%" height="100%" preserveAspectRatio="none" focusable="false">
        <defs>
          <filter id="fog-far" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.0026 0.012" numOctaves="3" seed="7" result="n" />
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 2.4 -0.85" result="a" />
            <feFlood style={{ floodColor: 'var(--text-muted)' }} result="c" />
            <feComposite in="c" in2="a" operator="in" />
          </filter>
        </defs>
        <rect width="100%" height="100%" filter="url(#fog-far)" />
      </svg>

      <svg
        className="skyline"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMaxYMax slice"
        focusable="false"
      >
        {/* distant buildings */}
        <g className="sky-far">
          {FAR.map((b, i) => (
            <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} />
          ))}
        </g>
        <g className="sky-mid">
          {MID.map((b, i) => (
            <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} />
          ))}
        </g>

        {/* ambulance bay: low canopy, posts, parked ambulance */}
        <g className="sky-main">
          <rect x="690" y="76" width="100" height="3" />
          <rect x="694" y="79" width="3" height={G - 79} />
          <rect x="744" y="79" width="3" height={G - 79} />
          <rect x="785" y="79" width="3" height={G - 79} />
          <rect x="708" y="84" width="30" height="12" />
          <rect x="738" y="88" width="9" height="8" />
        </g>
        <rect className="sky-lit" x="716" y="86" width="3" height="3" />
        <rect className="sky-beacon" x="722" y="82" width="4" height="2" />

        {/* hospital block + main tower + wing */}
        <g className="sky-main">
          <rect x={BLOCK.x} y={BLOCK.y} width={BLOCK.w} height={BLOCK.h} />
          <rect x={TOWER.x} y={TOWER.y} width={TOWER.w} height={TOWER.h} />
          <rect x={TOWER.x + 32} y={TOWER.y - 10} width={TOWER.w - 64} height="10" />
          <rect x={TOWER.x + 60} y={TOWER.y - 22} width="2" height="12" />
          <rect x={WING.x} y={WING.y} width={WING.w} height={WING.h} />
          {/* helipad platform on the wing roof */}
          <rect x={WING.x + 16} y={WING.y - 6} width="60" height="2" />
          <rect x={WING.x + 20} y={WING.y - 4} width="2" height="4" />
          <rect x={WING.x + 70} y={WING.y - 4} width="2" height="4" />
        </g>
        <g className="sky-pad">
          <ellipse cx={WING.x + 46} cy={WING.y - 7.2} rx="20" ry="1.8" />
          <path d={`M${WING.x + 41} ${WING.y - 8.6}v2.8M${WING.x + 51} ${WING.y - 8.6}v2.8M${WING.x + 41} ${WING.y - 7.2}h10`} />
        </g>
        <rect className="sky-beacon" x={WING.x + 14} y={WING.y - 8} width="3" height="2" />
        <rect className="sky-beacon" x={TOWER.x + 60} y={TOWER.y - 24} width="2" height="2" />

        {/* tower cross sign (unlit hospital mark) */}
        <g className="sky-sign">
          <path d={`M${TOWER.x + 59} ${TOWER.y + 3}h4v3h3v4h-3v3h-4v-3h-3v-4h3z`} />
        </g>

        {/* windows */}
        <g>
          {[...TOWER_WIN, ...WING_WIN, ...BLOCK_WIN].map((w, i) => (
            <rect
              key={i}
              className={`${w.lit ? 'sky-win-lit' : 'sky-win'}${w.tw ? ` tw tw-${w.tw}` : ''}`}
              x={w.x}
              y={w.y}
              width="4"
              height="3"
            />
          ))}
        </g>

        {/* ground */}
        <rect className="sky-ground" x="0" y={G} width={W} height={H - G} />
      </svg>

      {/* Fog layer in front of the skyline */}
      <svg className="fog fog--near" width="100%" height="100%" preserveAspectRatio="none" focusable="false">
        <defs>
          <filter id="fog-near" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.0034 0.02" numOctaves="2" seed="23" result="n" />
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 2.6 -1.0" result="a" />
            <feFlood style={{ floodColor: 'var(--text-muted)' }} result="c" />
            <feComposite in="c" in2="a" operator="in" />
          </filter>
        </defs>
        <rect width="100%" height="100%" filter="url(#fog-near)" />
      </svg>
      <div className="horizon-scrim" />
    </div>
  );
}
