import { Fragment } from 'react';
import { Assignment, Employee, Shift } from '../types';
import { CheckGlyph, CrossGlyph } from './ui';
import { RULE_ORDER, auditAssignment } from './ruleAudit';

interface ExplanationsPanelProps {
  assignments: Assignment[];
  onHoverShift: (shiftId: string | null) => void;
  employees?: Employee[];
  shifts?: Shift[];
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const TIME_RE =
  /(\d{1,2}(?::\d{2})?\s?(?:AM|PM)(?:\s?[-–]\s?\d{1,2}(?::\d{2})?\s?(?:AM|PM))?|\d+(?:\.\d+)?\s?(?:minutes|hours|h|m)\b)/;

/** Splits the solver sentence so names render bold and times mono. Text content is unchanged. */
function RichReason({ text, names }: { text: string; names: string[] }) {
  const sorted = [...names].sort((a, b) => b.length - a.length).map(escapeRe);
  const nameRe = sorted.length ? new RegExp(`(${sorted.join('|')})`) : null;
  const nodes: React.ReactNode[] = [];
  const parts = nameRe ? text.split(nameRe) : [text];
  parts.forEach((part, i) => {
    if (nameRe && i % 2 === 1) {
      nodes.push(<strong key={`n${i}`}>{part}</strong>);
      return;
    }
    part.split(TIME_RE).forEach((seg, j) => {
      if (j % 2 === 1) nodes.push(<span key={`t${i}-${j}`} className="t">{seg}</span>);
      else nodes.push(<Fragment key={`s${i}-${j}`}>{seg}</Fragment>);
    });
  });
  return <>{nodes}</>;
}

export function ExplanationsPanel({
  assignments,
  onHoverShift,
  employees = [],
  shifts = [],
}: ExplanationsPanelProps) {
  const names = employees.map((e) => e.name);

  return (
    <section aria-label="Why This Changed" className="panel">
      <div className="panel-head">
        <h2 className="panel-title">Why This Changed</h2>
        <span className="panel-count">{assignments.length} steps</span>
      </div>

      <div className="panel-body panel-bottom">
        <ol className="list" aria-label="Reassignment explanations">
          {assignments.map((a, idx) => {
            const audit = auditAssignment(a, employees, shifts, assignments);
            return (
              <li
                key={a.shiftId}
                tabIndex={0}
                data-shift-id={a.shiftId}
                onMouseEnter={() => a.changed && onHoverShift(a.shiftId)}
                onMouseLeave={() => onHoverShift(null)}
                onFocus={() => a.changed && onHoverShift(a.shiftId)}
                onBlur={() => onHoverShift(null)}
                className={`expl-row${a.changed ? ' is-changed' : ''}`}
              >
                <span className="expl-step" aria-hidden="true">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <p className="expl-text">
                  <RichReason text={a.reason} names={names} />
                </p>
                {audit && (
                  <div className="audit" role="group" aria-label="Rule audit">
                    {RULE_ORDER.map((rule) => (
                      <span key={rule} className="chip chip--audit">
                        {audit[rule] ? (
                          <CheckGlyph className="glyph-ok" size={10} />
                        ) : (
                          <CrossGlyph className="glyph-fail" size={10} />
                        )}
                        <span className="sr-only">{audit[rule] ? 'passes ' : 'fails '}</span>
                        {rule}
                      </span>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
