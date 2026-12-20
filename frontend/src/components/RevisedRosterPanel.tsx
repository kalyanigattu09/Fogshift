import { Assignment, Employee, Shift } from '../types';
import { ArrowGlyph, Avatar, CrossGlyph, RoleChip, formatHourRange } from './ui';

interface RevisedRosterPanelProps {
  shifts: Shift[];
  employees: Employee[];
  assignments: Assignment[];
  highlightedShiftId: string | null;
  /** changes every rebuild so changed rows replay their amber fade-in */
  resultId?: string;
  /** extra delay (ms) while the page intro is still playing */
  motionBase?: number;
}

export function RevisedRosterPanel({
  shifts,
  employees,
  assignments,
  highlightedShiftId,
  resultId = '',
  motionBase = 0,
}: RevisedRosterPanelProps) {
  const empMap = new Map(employees.map((e) => [e.id, e]));
  const assignmentMap = new Map(assignments.map((a) => [a.shiftId, a]));
  const changedCount = assignments.filter((a) => a.changed).length;

  let changedIndex = 0;

  return (
    <section aria-label="Revised Roster" className="panel">
      <div className="panel-head">
        <h2 className="panel-title">Revised Roster</h2>
        <span className="panel-count panel-count--amber">{changedCount} changed</span>
      </div>

      <div className="panel-body panel-bottom">
        <ul className="list" aria-label="Revised assignments" style={{ ['--mb' as string]: `${motionBase}ms` } as React.CSSProperties}>
          {shifts.map((shift) => {
            const assignment = assignmentMap.get(shift.id);
            const emp = assignment ? empMap.get(assignment.employeeId) : undefined;
            const prevEmp = empMap.get(shift.originalEmployeeId);
            const isChanged = assignment?.changed ?? false;
            const isUncovered = !assignment;
            const isHighlighted = highlightedShiftId === shift.id;
            const staggerIdx = isChanged ? Math.min(changedIndex++, 8) : 0;
            const time = formatHourRange(shift.startHour, shift.endHour);

            if (isUncovered) {
              return (
                <li
                  key={shift.id}
                  data-rev-shift-id={shift.id}
                  className={`row row-uncovered${isHighlighted ? ' is-hl' : ''}`}
                >
                  <span className="row-time">{time}</span>
                  <span className="name" style={{ fontWeight: 600, minWidth: 0 }}>
                    {shift.name}
                  </span>
                  <RoleChip role={shift.role} />
                  <span className="tag tag--red">
                    <CrossGlyph size={12} />
                    UNCOVERED
                  </span>
                </li>
              );
            }

            if (isChanged) {
              return (
                <li
                  key={`${resultId}-${shift.id}-${emp?.id}`}
                  data-rev-shift-id={shift.id}
                  style={{ ['--i' as string]: staggerIdx } as React.CSSProperties}
                  className={`row row-changed${isHighlighted ? ' is-hl' : ''}`}
                >
                  <div className="row-line">
                    <div className="row-name">
                      <span className="row-time">{time}</span>
                      {emp && <Avatar name={emp.name} role={emp.role} />}
                      <span className="name" style={{ marginLeft: 8 }}>
                        {emp?.name}
                      </span>
                    </div>
                    <span className="tag tag--amber">
                      <ArrowGlyph size={12} />
                      REASSIGNED
                    </span>
                  </div>
                  <div className="row-sub2">
                    <span>{shift.name}</span>
                    {prevEmp && (
                      <span className="was">
                        <b>WAS</b>
                        <ArrowGlyph size={12} />
                        <span>{prevEmp.name}</span>
                      </span>
                    )}
                  </div>
                </li>
              );
            }

            return (
              <li key={shift.id} data-rev-shift-id={shift.id} className="row row-kept">
                <span className="row-time">{time}</span>
                <div className="row-name">
                  {emp && <Avatar name={emp.name} role={emp.role} />}
                  <span className="name">{emp?.name}</span>
                </div>
                <RoleChip role={shift.role} />
                <span className="tag tag--muted">
                  <span className="tag-dot" aria-hidden="true" />
                  KEPT
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
