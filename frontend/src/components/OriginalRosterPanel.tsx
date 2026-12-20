import { Assignment, Employee, Shift, Ward } from '../types';
import { Avatar, RoleChip, SeniorityTag, formatHourRange } from './ui';

interface OriginalRosterPanelProps {
  shifts: Shift[];
  employees: Employee[];
  delayedIds: Set<string>;
  /** read-only: used to mark rows whose shift changed hands or went uncovered */
  assignments?: Assignment[];
}

export function OriginalRosterPanel({
  shifts,
  employees,
  delayedIds,
  assignments = [],
}: OriginalRosterPanelProps) {
  const empMap = new Map(employees.map((e) => [e.id, e]));
  const assignmentMap = new Map(assignments.map((a) => [a.shiftId, a]));
  const wards: Ward[] = ['Ward A', 'Ward B'];

  const content = (
    <div className="scroll-cap ops-scroll">
      {wards.map((ward) => {
        const wardShifts = shifts.filter((s) => s.ward === ward);
        return (
          <div key={ward}>
            <div className="group-head">
              <h3 className="legend">{ward}</h3>
            </div>
            <ul className="list" aria-label={`${ward} original assignments`}>
              {wardShifts.map((shift) => {
                const emp = empMap.get(shift.originalEmployeeId);
                const a = assignmentMap.get(shift.id);
                const isDelayed = emp ? delayedIds.has(emp.id) : false;
                const lostHolder = assignments.length > 0 && (!a || a.changed);
                const displaced = isDelayed || lostHolder;
                return (
                  <li
                    key={shift.id}
                    data-orig-shift-id={shift.id}
                    className={`row row-orig${displaced ? ' row--displaced' : ''}`}
                  >
                    <span className="row-time">{formatHourRange(shift.startHour, shift.endHour)}</span>
                    <div className="row-name">
                      {emp && <Avatar name={emp.name} role={emp.role} />}
                      <div className="stack">
                        <span className="name" title={emp?.name}>{emp?.name ?? 'Unassigned'}</span>
                        {displaced && <span className="tag tag--amber">DISPLACED</span>}
                      </div>
                    </div>
                    <RoleChip role={shift.role} />
                    <SeniorityTag seniority={emp?.seniority} />
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </div>
  );

  return (
    <section aria-label="Original Roster" className="panel">
      {/* Tablet + desktop */}
      <div className="orig-desktop">
        <div className="panel-head">
          <h2 className="panel-title">Original Roster</h2>
          <span className="panel-count">{shifts.length} shifts</span>
        </div>
        <div className="panel-body panel-bottom">{content}</div>
      </div>

      {/* Mobile: native collapsible */}
      <details className="orig-details orig-mobile">
        <summary className="panel-head" style={{ borderBottom: 0 }}>
          <h2 className="panel-title">Original Roster</h2>
          <span className="panel-count">
            {shifts.length} shifts
            <svg className="chev" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M4 2.5L8 6L4 9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
            </svg>
          </span>
        </summary>
        <div className="panel-body panel-bottom" style={{ borderTop: '1px solid var(--border)' }}>
          {content}
        </div>
      </details>
    </section>
  );
}
