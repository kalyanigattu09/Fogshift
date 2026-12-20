import {
  Assignment,
  Delay,
  Employee,
  RebuildResult,
  ScorecardMetrics,
  Shift,
  UncoveredShift,
} from '../types';

const MAX_DAILY_HOURS = 8;
const MIN_REST_HOURS = 8;

function shiftsOverlap(a: Shift, b: Shift): boolean {
  return a.startHour < b.endHour && b.startHour < a.endHour;
}

function getBlockingReason(
  emp: Employee,
  shift: Shift,
  assignedShifts: Shift[],
  delayMap: Map<string, Delay>
): string | null {
  if (emp.role !== shift.role) {
    return `${emp.name} is a ${emp.role}, not a ${shift.role}.`;
  }

  const delay = delayMap.get(emp.id);
  if (delay) {
    return `${emp.name} is delayed ${delay.delayMinutes} minutes due to fog.`;
  }

  if (shift.requiresSenior && emp.seniority !== 'senior') {
    return `${emp.name} cannot cover ${shift.name} because the shift requires a senior ${shift.role}.`;
  }

  for (const existing of assignedShifts) {
    if (shiftsOverlap(existing, shift)) {
      return `${emp.name} is already assigned to overlapping shift (${existing.name}).`;
    }
  }

  const shiftDuration = shift.endHour - shift.startHour;
  const currentHours = assignedShifts.reduce(
    (sum, s) => sum + (s.endHour - s.startHour),
    0
  );
  if (currentHours + shiftDuration > MAX_DAILY_HOURS) {
    return `${emp.name} was not assigned because they would exceed ${MAX_DAILY_HOURS} hours.`;
  }

  const restFromPrev = shift.startHour - emp.previousShiftEndHour;
  if (restFromPrev < MIN_REST_HOURS) {
    return `${emp.name} has only ${restFromPrev}h rest (minimum ${MIN_REST_HOURS}h required).`;
  }

  for (const existing of assignedShifts) {
    const gapAfter = shift.startHour - existing.endHour;
    const gapBefore = existing.startHour - shift.endHour;
    if (gapAfter >= 0 && gapAfter < MIN_REST_HOURS) {
      return `${emp.name} would have only ${gapAfter}h rest after ${existing.name}.`;
    }
    if (gapBefore >= 0 && gapBefore < MIN_REST_HOURS) {
      return `${emp.name} would have only ${gapBefore}h rest before ${existing.name}.`;
    }
  }

  return null;
}

function rankCandidates(
  candidates: Employee[],
  shift: Shift,
  allShifts: Shift[]
): Employee[] {
  const originalHolderIds = new Set(allShifts.map((s) => s.originalEmployeeId));
  return [...candidates].sort((a, b) => {
    // 1. Original assignee of this shift first
    if (a.id === shift.originalEmployeeId) return -1;
    if (b.id === shift.originalEmployeeId) return 1;

    // 2. Same ward preference
    const aSameWard = a.ward === shift.ward ? 0 : 1;
    const bSameWard = b.ward === shift.ward ? 0 : 1;
    if (aSameWard !== bSameWard) return aSameWard - bSameWard;

    // 3. Prefer backup/unassigned staff over pulling someone off another shift
    const aIsOriginalElsewhere = originalHolderIds.has(a.id) ? 1 : 0;
    const bIsOriginalElsewhere = originalHolderIds.has(b.id) ? 1 : 0;
    if (aIsOriginalElsewhere !== bIsOriginalElsewhere) {
      return aIsOriginalElsewhere - bIsOriginalElsewhere;
    }

    // 4. Prefer junior for non-senior shifts so seniors stay free for senior shifts
    if (!shift.requiresSenior) {
      const aSenior = a.seniority === 'senior' ? 1 : 0;
      const bSenior = b.seniority === 'senior' ? 1 : 0;
      if (aSenior !== bSenior) return aSenior - bSenior;
    }

    return a.name.localeCompare(b.name);
  });
}

export function solveRoster(
  employees: Employee[],
  shifts: Shift[],
  delays: Delay[]
): RebuildResult {
  const delayMap = new Map<string, Delay>();
  for (const d of delays) {
    delayMap.set(d.employeeId, d);
  }

  const empMap = new Map<string, Employee>();
  for (const e of employees) {
    empMap.set(e.id, e);
  }

  // Order shifts: senior-required shifts first so they get priority
  const orderedShifts = [...shifts].sort((a, b) => {
    if (a.requiresSenior !== b.requiresSenior) {
      return a.requiresSenior ? -1 : 1;
    }
    return a.startHour - b.startHour;
  });

  let bestAssignmentMap = new Map<string, string>();

  function backtrack(
    shiftIdx: number,
    currentMap: Map<string, string>,
    empShifts: Map<string, Shift[]>
  ): boolean {
    if (shiftIdx === orderedShifts.length) {
      bestAssignmentMap = new Map(currentMap);
      return true;
    }

    const shift = orderedShifts[shiftIdx];
    const validCandidates = employees.filter((emp) => {
      const assigned = empShifts.get(emp.id) ?? [];
      return getBlockingReason(emp, shift, assigned, delayMap) === null;
    });

    const ranked = rankCandidates(validCandidates, shift, shifts);

    for (const candidate of ranked) {
      currentMap.set(shift.id, candidate.id);
      const prevList = empShifts.get(candidate.id) ?? [];
      empShifts.set(candidate.id, [...prevList, shift]);

      if (currentMap.size > bestAssignmentMap.size) {
        bestAssignmentMap = new Map(currentMap);
      }

      const solved = backtrack(shiftIdx + 1, currentMap, empShifts);
      if (solved) return true;

      // Backtrack
      currentMap.delete(shift.id);
      empShifts.set(candidate.id, prevList);
    }

    // Also try leaving this shift uncovered if no candidate worked, to maximize total coverage
    return backtrack(shiftIdx + 1, currentMap, empShifts);
  }

  backtrack(0, new Map(), new Map());

  // Build final assignments, explanations, and uncovered shifts
  const assignments: Assignment[] = [];
  const uncoveredShifts: UncoveredShift[] = [];
  const explanations: string[] = [];

  // Reconstruct empShifts from bestAssignmentMap for accurate blocking reasons
  const finalEmpShifts = new Map<string, Shift[]>();
  for (const [shiftId, empId] of bestAssignmentMap.entries()) {
    const s = shifts.find((x) => x.id === shiftId);
    if (s) {
      const list = finalEmpShifts.get(empId) ?? [];
      list.push(s);
      finalEmpShifts.set(empId, list);
    }
  }

  for (const shift of shifts) {
    const assignedEmpId = bestAssignmentMap.get(shift.id);
    const originalEmp = empMap.get(shift.originalEmployeeId);
    const originalDelay = delayMap.get(shift.originalEmployeeId);

    if (assignedEmpId) {
      const assignedEmp = empMap.get(assignedEmpId)!;
      const changed = assignedEmpId !== shift.originalEmployeeId;
      let reason = '';

      if (!changed) {
        reason = `${assignedEmp.name} remains on ${shift.name} (${shift.timeLabel}) with no conflicts.`;
      } else if (originalEmp && originalDelay) {
        reason = `${assignedEmp.name} moved to ${shift.name} because ${originalEmp.name} is delayed ${originalDelay.delayMinutes} minutes.`;
      } else {
        reason = `${assignedEmp.name} assigned to ${shift.name} to balance ward coverage.`;
      }

      assignments.push({
        shiftId: shift.id,
        employeeId: assignedEmpId,
        changed,
        reason,
      });

      if (changed) {
        explanations.push(reason);
      }
    } else {
      // Explain why each same-role employee could not cover this shift
      const sameRoleEmployees = employees.filter((e) => e.role === shift.role);
      const blockingReasons = sameRoleEmployees
        .map((e) =>
          getBlockingReason(e, shift, finalEmpShifts.get(e.id) ?? [], delayMap)
        )
        .filter((r): r is string => r !== null);

      uncoveredShifts.push({
        shiftId: shift.id,
        shiftName: shift.name,
        ward: shift.ward,
        blockingReasons,
      });

      explanations.push(
        `UNCOVERED: ${shift.name} (${shift.ward}) — ${blockingReasons[0] ?? 'No eligible staff available.'}`
      );
    }
  }

  const seniorRequired = shifts.filter((s) => s.requiresSenior).length;
  const seniorMet = shifts.filter((s) => {
    if (!s.requiresSenior) return false;
    const empId = bestAssignmentMap.get(s.id);
    if (!empId) return false;
    return empMap.get(empId)?.seniority === 'senior';
  }).length;

  const coveragePercent = Math.round((assignments.length / shifts.length) * 100);

  const scorecard: ScorecardMetrics = {
    coveragePercent,
    restViolations: 0,
    maxHoursViolations: 0,
    seniorCoverageMet: seniorMet,
    seniorCoverageRequired: seniorRequired,
  };

  return {
    id: `rebuild-${Date.now()}`,
    timestamp: new Date().toISOString(),
    assignments,
    uncoveredShifts,
    explanations,
    scorecard,
  };
}
