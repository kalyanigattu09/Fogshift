import { useLayoutEffect, useState, RefObject } from 'react';
import { Assignment, Shift, UncoveredShift } from '../types';
import { classifyBlockingReason } from './ruleAudit';

interface DiffRailProps {
  containerRef: RefObject<HTMLDivElement | null>;
  shifts: Shift[];
  assignments: Assignment[];
  uncoveredShifts: UncoveredShift[];
  highlightedShiftId: string | null;
  /** changes every rebuild so the traces redraw */
  resultId?: string;
  /** extra ms added to all trace delays while the page intro plays */
  motionBase?: number;
}

interface TraceLine {
  id: string;
  shiftId: string;
  kind: 'changed' | 'uncovered';
  points: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  labelX: number;
  labelY: number;
  label: string;
  length: number;
  fromOrig: boolean;
}

const LANE_FROM = 64; // px right of the channel's left edge
const LABEL_X = 8;
const DESKTOP = '(min-width: 1200px)';

function hh(n: number) {
  return String(n).padStart(2, '0');
}

/**
 * Purely presentational overlay. Reads existing state + DOM geometry only; never mutates data.
 * Each trace: dot at the delayed/displaced row, horizontal/vertical polyline with a single vertical
 * step, mono label, arrowhead into the changed Revised row (or a red stop bar for uncovered shifts).
 */
export function DiffRail({
  containerRef,
  shifts,
  assignments,
  uncoveredShifts,
  highlightedShiftId,
  resultId = '',
  motionBase = 0,
}: DiffRailProps) {
  const [traces, setTraces] = useState<TraceLine[]>([]);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let raf = 0;

    function compute() {
      const el = containerRef.current;
      if (!el) return;
      if (typeof window.matchMedia === 'function' && !window.matchMedia(DESKTOP).matches) {
        setTraces([]);
        return;
      }
      const rect = el.getBoundingClientRect();
      setSize({ width: rect.width, height: rect.height });

      type Raw = {
        shift: Shift;
        kind: 'changed' | 'uncovered';
        startX: number;
        startY: number;
        endX: number;
        endY: number;
        label: string;
        fromOrig: boolean;
      };
      const raws: Raw[] = [];

      const rel = (r: DOMRect) => ({
        left: r.left - rect.left,
        right: r.right - rect.left,
        midY: r.top + r.height / 2 - rect.top,
      });

      for (const a of assignments.filter((x) => x.changed)) {
        const shift = shifts.find((s) => s.id === a.shiftId);
        if (!shift) continue;
        const delayedEl = el.querySelector(`[data-delayed-emp-id="${shift.originalEmployeeId}"]`);
        const origEl = el.querySelector(`[data-orig-shift-id="${shift.id}"]`);
        const revEl = el.querySelector(`[data-rev-shift-id="${shift.id}"]`);
        const startEl = delayedEl || origEl;
        if (!startEl || !revEl) continue;
        const s = rel(startEl.getBoundingClientRect());
        const r = rel(revEl.getBoundingClientRect());
        raws.push({
          shift,
          kind: 'changed',
          startX: s.right,
          startY: s.midY,
          endX: r.left,
          endY: r.midY,
          label: `${hh(shift.startHour)}–${hh(shift.endHour)}`,
          fromOrig: !delayedEl,
        });
      }

      for (const u of uncoveredShifts) {
        const shift = shifts.find((s) => s.id === u.shiftId);
        if (!shift) continue;
        const origEl = el.querySelector(`[data-orig-shift-id="${shift.id}"]`);
        const revEl = el.querySelector(`[data-rev-shift-id="${shift.id}"]`);
        if (!origEl || !revEl) continue;
        const s = rel(origEl.getBoundingClientRect());
        const r = rel(revEl.getBoundingClientRect());
        raws.push({
          shift,
          kind: 'uncovered',
          startX: s.right,
          startY: s.midY,
          endX: r.left,
          endY: r.midY,
          label: classifyBlockingReason(u.blockingReasons[0] ?? ''),
          fromOrig: true,
        });
      }

      // Distinct vertical lanes, ordered top to bottom, so elbows never share an x.
      const order = [...raws].sort((a, b) => a.startY - b.startY);
      const n = order.length;
      const step = n > 1 ? Math.min(10, 36 / (n - 1)) : 0;

      const next: TraceLine[] = raws.map((raw) => {
        const lane = order.indexOf(raw);
        const channelLeft = raw.endX - 128;
        const laneX = Math.round(channelLeft + LANE_FROM + lane * step);
        const endAt = raw.kind === 'uncovered' ? raw.endX - 10 : raw.endX;
        const pts = `${raw.startX},${raw.startY} ${laneX},${raw.startY} ${laneX},${raw.endY} ${endAt},${raw.endY}`;
        const len =
          Math.abs(laneX - raw.startX) + Math.abs(raw.endY - raw.startY) + Math.abs(endAt - laneX);
        return {
          id: `${raw.kind === 'uncovered' ? 'trace-unc-' : 'trace-'}${raw.shift.id}`,
          shiftId: raw.shift.id,
          kind: raw.kind,
          points: pts,
          startX: raw.startX,
          startY: raw.startY,
          endX: endAt,
          endY: raw.endY,
          labelX: Math.round(channelLeft + LABEL_X),
          labelY: raw.startY,
          label: raw.label,
          length: Math.max(Math.ceil(len), 10),
          fromOrig: raw.fromOrig,
        };
      });

      setTraces(next);
    }

    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(compute);
    };
    // Panels fade up 8px during the intro; re-measure once that settles.
    const onAnimEnd = (e: AnimationEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && t.classList && t.classList.contains('intro-panel')) schedule();
    };

    compute();
    const ro = new ResizeObserver(schedule);
    ro.observe(container);
    window.addEventListener('resize', schedule);
    container.addEventListener('animationend', onAnimEnd);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', schedule);
      container.removeEventListener('animationend', onAnimEnd);
    };
  }, [containerRef, shifts, assignments, uncoveredShifts]);

  if (size.width === 0 || traces.length === 0) return null;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={size.width}
      height={size.height}
      className="trace-layer"
      style={{ ['--mb' as string]: `${motionBase}ms` } as React.CSSProperties}
    >
      {traces.map((t, idx) => {
        const isHighlighted = highlightedShiftId === t.shiftId;
        const isDimmed = highlightedShiftId !== null && !isHighlighted;
        const red = t.kind === 'uncovered';
        const labelW = Math.max(40, t.label.length * 6.8 + 12);
        // labels sit on the first run; traces that begin in the Original column (or end in a
        // stop bar) carry theirs on the final run instead, so labels never stack on one row
        const labelX = red ? t.endX - 8 - labelW : t.fromOrig ? t.endX - 14 - labelW : t.labelX;
        const labelY = red ? t.endY + 8 : t.fromOrig ? t.endY - 8 : t.labelY - 8;
        return (
          <g
            key={`${resultId}-${t.id}`}
            className={`trace${red ? ' trace--red' : ''}`}
            data-shift-id={t.shiftId}
            data-state={isHighlighted ? 'active' : isDimmed ? 'dim' : 'idle'}
            style={{ ['--i' as string]: idx, ['--len' as string]: t.length } as React.CSSProperties}
          >
            <polyline className="trace-line" points={t.points} />
            <circle className="trace-dot" cx={t.startX} cy={t.startY} r={3} />
            {red ? (
              <line className="trace-stop" x1={t.endX} y1={t.endY - 7} x2={t.endX} y2={t.endY + 7} />
            ) : (
              <polygon
                className="trace-arrow"
                points={`${t.endX - 8},${t.endY - 3.5} ${t.endX},${t.endY} ${t.endX - 8},${t.endY + 3.5}`}
              />
            )}
            <g className="trace-lab">
              <rect className="trace-label-box" x={labelX} y={labelY} width={labelW} height={16} rx={2} />
              <text className="trace-label" x={labelX + labelW / 2} y={labelY + 11.5} textAnchor="middle">
                {t.label}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
