import { Assignment, Employee, Shift } from '../types';

/**
 * Presentational rule audit. Re-derives, from data the app already holds
 * (employees, shifts, assignments), whether an assigned employee satisfies
 * each rule the solver documents. Nothing here feeds back into state.
 */
export type RuleKey = 'ROLE' | 'SENIORITY' | 'OVERLAP' | 'MAX 8H' | 'REST 8H';
export const RULE_ORDER: RuleKey[] = ['ROLE', 'SENIORITY', 'OVERLAP', 'MAX 8H', 'REST 8H'];

const MAX_DAILY_HOURS = 8;
const MIN_REST_HOURS = 8;

export function auditAssignment(
  assignment: Assignment,
  employees: Employee[],
  shifts: Shift[],
  allAssignments: Assignment[]
): Record<RuleKey, boolean> | null {
  const emp = employees.find((e) => e.id === assignment.employeeId);
  const shift = shifts.find((s) => s.id === assignment.shiftId);
  if (!emp || !shift) return null;

  const others = allAssignments
    .filter((a) => a.employeeId === emp.id && a.shiftId !== shift.id)
    .map((a) => shifts.find((s) => s.id === a.shiftId))
    .filter((s): s is Shift => Boolean(s));

  const overlap = others.some((o) => o.startHour < shift.endHour && shift.startHour < o.endHour);
  const hours =
    others.reduce((sum, o) => sum + (o.endHour - o.startHour), 0) + (shift.endHour - shift.startHour);
  const restPrev = shift.startHour - emp.previousShiftEndHour >= MIN_REST_HOURS;
  const restBetween = others.every((o) => {
    const after = shift.startHour - o.endHour;
    const before = o.startHour - shift.endHour;
    return !(after >= 0 && after < MIN_REST_HOURS) && !(before >= 0 && before < MIN_REST_HOURS);
  });

  return {
    ROLE: emp.role === shift.role,
    SENIORITY: !shift.requiresSenior || emp.seniority === 'senior',
    OVERLAP: !overlap,
    'MAX 8H': hours <= MAX_DAILY_HOURS,
    'REST 8H': restPrev && restBetween,
  };
}

/** Classifies a solver blocking-reason sentence into the rule that blocks it. */
export function classifyBlockingReason(reason: string): string {
  if (/is a .+, not a /.test(reason)) return 'ROLE';
  if (/is delayed \d+ minutes/.test(reason)) return 'FOG DELAY';
  if (/requires a senior/.test(reason)) return 'SENIORITY';
  if (/overlapping shift/.test(reason)) return 'OVERLAP';
  if (/exceed \d+ hours/.test(reason)) return 'MAX 8H';
  if (/rest/.test(reason)) return 'REST 8H';
  return 'BLOCKED';
}

export function distinctRules(reasons: string[]): string[] {
  const out: string[] = [];
  for (const r of reasons) {
    const k = classifyBlockingReason(r);
    if (!out.includes(k)) out.push(k);
  }
  return out;
}
