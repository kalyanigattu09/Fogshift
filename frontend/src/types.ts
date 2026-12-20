export type Role = 'doctor' | 'nurse' | 'technician' | 'receptionist';
export type Seniority = 'senior' | 'junior';
export type Ward = 'Ward A' | 'Ward B';

export interface Employee {
  id: string;
  name: string;
  role: Role;
  seniority: Seniority;
  ward: Ward;
  defaultShiftLabel: string;
  /** Hours from midnight, e.g. 8 for 8 AM */
  shiftStartHour: number;
  /** Hours from midnight, e.g. 16 for 4 PM */
  shiftEndHour: number;
  /** Hours worked in the previous 24h before this shift */
  previousShiftEndHour: number;
}

export interface Shift {
  id: string;
  name: string;
  ward: Ward;
  role: Role;
  requiresSenior: boolean;
  startHour: number;
  endHour: number;
  timeLabel: string;
  originalEmployeeId: string;
}

export interface Delay {
  id: string;
  employeeId: string;
  delayMinutes: number;
  reason: string;
}

export interface Assignment {
  shiftId: string;
  employeeId: string;
  changed: boolean;
  reason: string;
}

export interface UncoveredShift {
  shiftId: string;
  shiftName: string;
  ward: Ward;
  blockingReasons: string[];
}

export interface ScorecardMetrics {
  coveragePercent: number;
  restViolations: number;
  maxHoursViolations: number;
  seniorCoverageMet: number;
  seniorCoverageRequired: number;
}

export interface RebuildResult {
  id: string;
  timestamp: string;
  assignments: Assignment[];
  uncoveredShifts: UncoveredShift[];
  explanations: string[];
  scorecard: ScorecardMetrics;
}

export interface ActivityItem {
  id: string;
  timestamp: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
}
