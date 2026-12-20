import { Shift, UncoveredShift } from '../types';
import { CheckGlyph, CrossGlyph, RoleChip, formatHourRange } from './ui';
import { distinctRules } from './ruleAudit';

interface UncoveredShiftsPanelProps {
  uncoveredShifts: UncoveredShift[];
  shifts?: Shift[];
}

export function UncoveredShiftsPanel({ uncoveredShifts, shifts = [] }: UncoveredShiftsPanelProps) {
  if (uncoveredShifts.length === 0) {
    return (
      <section aria-label="Uncovered Shifts" className="panel panel--emerald">
        <div className="covered-row">
          <span className="tag">
            <CheckGlyph size={14} />
            ALL SHIFTS COVERED
          </span>
          <span className="panel-count">0 uncovered</span>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="Uncovered Shifts" className="panel panel--red">
      <div className="panel-head">
        <h2 className="panel-title" style={{ color: 'var(--red)' }}>
          <CrossGlyph size={14} />
          Uncovered Shifts
        </h2>
        <span className="panel-count panel-count--red">{uncoveredShifts.length} uncovered</span>
      </div>

      <ul className="list" aria-label="Uncovered shifts">
        {uncoveredShifts.map((u) => {
          const shift = shifts.find((s) => s.id === u.shiftId);
          const rules = distinctRules(u.blockingReasons);
          return (
            <li key={u.shiftId} className="unc-item">
              <div className="unc-top">
                {shift && <span className="unc-time">{formatHourRange(shift.startHour, shift.endHour)}</span>}
                {shift && <RoleChip role={shift.role} />}
                <span className="unc-title">
                  {u.shiftName} <span className="unc-ward">({u.ward})</span>
                </span>
              </div>
              {rules.length > 0 && (
                <div className="unc-rules" role="group" aria-label="Blocking rules">
                  {rules.map((r) => (
                    <span key={r} className="chip chip--red-line">
                      <CrossGlyph size={10} />
                      {r}
                    </span>
                  ))}
                </div>
              )}
              <ul className="unc-reasons">
                {u.blockingReasons.map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
