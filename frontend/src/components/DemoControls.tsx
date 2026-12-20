import { CheckGlyph } from './ui';

export type DemoSelection = 'reset' | 'five' | 'violations' | null;

interface DemoControlsProps {
  onReset: () => void;
  onMarkFiveDelayed: () => void;
  onRebuild: () => void;
  onShowViolations: () => void;
  /** Derived from the current delays: which scenario is loaded. */
  selected?: DemoSelection;
}

export function DemoControls({
  onReset,
  onMarkFiveDelayed,
  onRebuild,
  onShowViolations,
  selected = null,
}: DemoControlsProps) {
  const sel = (k: DemoSelection) => (selected === k ? ' is-selected' : '');
  const Mark = ({ n, k }: { n: string; k: DemoSelection }) => (
    <span className="idx">
      {selected === k ? <CheckGlyph size={12} /> : null}
      {n}
    </span>
  );

  return (
    <div className="dock" role="region" aria-label="Demo controls">
      <div className="dock-inner">
        <span className="legend dock-label" style={{ flexShrink: 0 }}>
          DEMO CONTROLS
        </span>
        <div className="dock-scroll ops-scroll">
          <button type="button" onClick={onReset} aria-pressed={selected === 'reset'} className={`dock-btn${sel('reset')}`}>
            <Mark n="01" k="reset" />
            Reset scenario
          </button>
          <button type="button" onClick={onMarkFiveDelayed} aria-pressed={selected === 'five'} className={`dock-btn${sel('five')}`}>
            <Mark n="02" k="five" />
            Mark all five employees delayed
          </button>
          <button type="button" onClick={onRebuild} className="dock-btn">
            <span className="idx">03</span>
            Rebuild roster
          </button>
          <button
            type="button"
            onClick={onShowViolations}
            aria-pressed={selected === 'violations'}
            className={`dock-btn dock-btn--danger${sel('violations')}`}
          >
            <Mark n="04" k="violations" />
            Show rule violations
          </button>
        </div>
      </div>
    </div>
  );
}
