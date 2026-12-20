import { Delay, Employee } from '../types';
import { ArrowGlyph, Avatar, RoleChip, formatClock } from './ui';

interface DelayedEmployeesPanelProps {
  delays: Delay[];
  employees: Employee[];
}

function formatDelayDuration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0 && m > 0) return `+${h}h${String(m).padStart(2, '0')}`;
  if (h > 0) return `+${h}h00`;
  return `+${m}m`;
}

export function DelayedEmployeesPanel({ delays, employees }: DelayedEmployeesPanelProps) {
  const empMap = new Map(employees.map((e) => [e.id, e]));

  return (
    <section aria-label="Delayed Employees" className="panel" data-delayed-panel>
      <div className="panel-head">
        <h2 className="panel-title">Delayed Employees</h2>
        <span className="panel-count panel-count--amber">{delays.length} delayed</span>
      </div>

      <div className="panel-body panel-bottom">
        <div className="scroll-cap ops-scroll">
          {delays.length === 0 ? (
            <div className="empty">No fog delays reported.</div>
          ) : (
            <ul className="list" aria-label="Delayed employees">
              {delays.map((delay) => {
                const emp = empMap.get(delay.employeeId);
                const schedStart = emp ? formatClock(emp.shiftStartHour) : '--:--';
                const delayedArrival = emp ? formatClock(emp.shiftStartHour + delay.delayMinutes / 60) : '--:--';
                return (
                  <li key={delay.id} data-delayed-emp-id={delay.employeeId} className="row row-delayed">
                    <div className="row-line">
                      <div className="row-name">
                        {emp && <Avatar name={emp.name} role={emp.role} />}
                        <span className="name">{emp?.name ?? delay.employeeId}</span>
                        {emp && <RoleChip role={emp.role} />}
                      </div>
                      <span className="tag tag--amber">DELAYED</span>
                    </div>
                    <div className="row-sub">
                      <span className="sr-only">Scheduled start </span>
                      <span>{schedStart}</span>
                      <ArrowGlyph size={12} />
                      <span className="sr-only">, delayed arrival </span>
                      <span>{delayedArrival}</span>
                      <span className="delta">{formatDelayDuration(delay.delayMinutes)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
