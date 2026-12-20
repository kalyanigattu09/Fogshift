import { useEffect, useRef, useState } from 'react';
import { ScorecardMetrics } from '../types';
import { CheckGlyph, CrossGlyph, TriangleGlyph } from './ui';

interface ScorecardProps {
  metrics: ScorecardMetrics;
  totalShifts: number;
  /** changes on every rebuild so the numbers settle again */
  resultId?: string;
  /** true for the first result (page intro handles motion) */
  initial?: boolean;
}

type CellStatus = 'ok' | 'warn' | 'fail';

const STATUS = {
  ok: { label: 'OK', cls: 'chip--ok', Icon: CheckGlyph },
  warn: { label: 'WARN', cls: 'chip--warn', Icon: TriangleGlyph },
  fail: { label: 'FAIL', cls: 'chip--fail', Icon: CrossGlyph },
} as const;

function StatusChip({ status }: { status: CellStatus }) {
  const { label, cls, Icon } = STATUS[status];
  return (
    <span className={`chip ${cls}`}>
      <Icon size={12} />
      {label}
    </span>
  );
}

/** Settles numbers inside a string (e.g. "83%", "2/3") over ~600ms. Tabular, so no layout shift. */
function SettleText({ text, runKey, skipFirst }: { text: string; runKey: string; skipFirst: boolean }) {
  const [display, setDisplay] = useState(text);
  const prevText = useRef<string | null>(null);
  const first = useRef(true);

  useEffect(() => {
    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const target = (text.match(/\d+/g) ?? []).map(Number);
    const from = prevText.current ? (prevText.current.match(/\d+/g) ?? []).map(Number) : target.map(() => 0);
    const wasFirst = first.current;
    first.current = false;
    prevText.current = text;

    if (reduce || target.length === 0 || (wasFirst && skipFirst)) {
      setDisplay(text);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const DUR = 600;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / DUR);
      const eased = 1 - Math.pow(1 - p, 3);
      let i = 0;
      setDisplay(
        text.replace(/\d+/g, () => {
          const a = from[i] ?? 0;
          const b = target[i] ?? 0;
          i += 1;
          return String(Math.round(a + (b - a) * eased));
        })
      );
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runKey, text]);

  return <>{display}</>;
}

export function Scorecard({ metrics, totalShifts, resultId = '', initial = false }: ScorecardProps) {
  const coverageStatus: CellStatus =
    metrics.coveragePercent === 100 ? 'ok' : metrics.coveragePercent >= 80 ? 'warn' : 'fail';
  const restStatus: CellStatus = metrics.restViolations === 0 ? 'ok' : 'fail';
  const maxHoursStatus: CellStatus = metrics.maxHoursViolations === 0 ? 'ok' : 'fail';
  const seniorStatus: CellStatus =
    metrics.seniorCoverageMet === metrics.seniorCoverageRequired
      ? 'ok'
      : metrics.seniorCoverageMet > 0
        ? 'warn'
        : 'fail';

  const coveredCount = Math.round((metrics.coveragePercent / 100) * totalShifts);

  const cells: {
    key: string;
    label: string;
    spoken: string;
    value: string;
    subline: string;
    status: CellStatus;
    bar?: boolean;
  }[] = [
    {
      key: 'coverage',
      label: 'COVERAGE',
      spoken: `Coverage: ${metrics.coveragePercent} percent, ${coveredCount} of ${totalShifts} shifts`,
      value: `${metrics.coveragePercent}%`,
      subline: `${coveredCount} / ${totalShifts} shifts`,
      status: coverageStatus,
      bar: true,
    },
    {
      key: 'rest',
      label: 'REST VIOLATIONS',
      spoken: `Rest violations: ${metrics.restViolations}`,
      value: `${metrics.restViolations}`,
      subline: 'min 8h rest',
      status: restStatus,
    },
    {
      key: 'maxhours',
      label: 'MAX-HOURS VIOLATIONS',
      spoken: `Max-hours violations: ${metrics.maxHoursViolations}`,
      value: `${metrics.maxHoursViolations}`,
      subline: 'limit 8h',
      status: maxHoursStatus,
    },
    {
      key: 'senior',
      label: 'SENIOR COVERAGE',
      spoken: `Senior coverage: ${metrics.seniorCoverageMet} of ${metrics.seniorCoverageRequired} senior-required shifts`,
      value: `${metrics.seniorCoverageMet}/${metrics.seniorCoverageRequired}`,
      subline: 'senior-req shifts',
      status: seniorStatus,
    },
  ];

  return (
    <section aria-label="Roster Compliance Scorecard" className="score">
      {cells.map((cell, i) => (
        <div
          key={cell.key}
          role="group"
          aria-label={`${cell.spoken}, status ${STATUS[cell.status].label}`}
          className={`cell cell--${cell.status} intro-cell`}
          style={{ ['--i' as string]: i } as React.CSSProperties}
        >
          <div className="cell-head" aria-hidden="true">
            <span className="legend">{cell.label}</span>
            <StatusChip status={cell.status} />
          </div>
          <div className="cell-value" aria-hidden="true">
            <SettleText text={cell.value} runKey={resultId} skipFirst={initial} />
          </div>
          <div className="cell-sub" aria-hidden="true">
            {cell.subline}
          </div>
          {cell.bar && totalShifts > 0 && (
            <div className="cov-bar" aria-hidden="true">
              {Array.from({ length: totalShifts }, (_, n) => (
                <i key={n} className={n < coveredCount ? 'on' : ''} />
              ))}
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
