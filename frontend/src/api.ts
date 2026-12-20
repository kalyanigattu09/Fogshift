/// <reference types="vite/client" />
import { DEFAULT_FOG_DELAYS, SEED_EMPLOYEES, SEED_SHIFTS } from './data/seed';
import { solveRoster } from './solver/solver';
import { ActivityItem, Delay, Employee, RebuildResult, Shift } from './types';

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export const isDemoMode = !API_URL;

// In-memory store for local mock mode
let mockDelays: Delay[] = [];
let mockActivity: ActivityItem[] = [
  {
    id: 'act-init',
    timestamp: new Date().toISOString(),
    message: 'Demo scenario loaded: 12 employees and 6 shifts ready.',
    type: 'info',
  },
];

export async function fetchEmployees(): Promise<Employee[]> {
  if (!API_URL) return SEED_EMPLOYEES;
  const res = await fetch(`${API_URL}/employees`);
  if (!res.ok) throw new Error('Failed to fetch employees');
  return res.json();
}

export async function fetchShifts(): Promise<Shift[]> {
  if (!API_URL) return SEED_SHIFTS;
  const res = await fetch(`${API_URL}/shifts`);
  if (!res.ok) throw new Error('Failed to fetch shifts');
  return res.json();
}

export async function fetchDelays(): Promise<Delay[]> {
  if (!API_URL) return mockDelays;
  const res = await fetch(`${API_URL}/delays`);
  if (!res.ok) throw new Error('Failed to fetch delays');
  return res.json();
}

export async function fetchActivity(): Promise<ActivityItem[]> {
  if (!API_URL) return mockActivity;
  const res = await fetch(`${API_URL}/activity`);
  if (!res.ok) throw new Error('Failed to fetch activity');
  return res.json();
}

export async function rebuildRoster(delays: Delay[]): Promise<RebuildResult> {
  if (!API_URL) {
    mockDelays = delays;
    const result = solveRoster(SEED_EMPLOYEES, SEED_SHIFTS, delays);
    const changedCount = result.assignments.filter((a) => a.changed).length;
    const newItem: ActivityItem = {
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString(),
      message: `Rebuilt roster: ${changedCount} change(s), ${result.uncoveredShifts.length} uncovered.`,
      type: result.uncoveredShifts.length > 0 ? 'warning' : 'success',
    };
    mockActivity = [newItem, ...mockActivity].slice(0, 15);
    return result;
  }

  const res = await fetch(`${API_URL}/rebuild`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ delays }),
  });
  if (!res.ok) throw new Error('Failed to rebuild roster');
  return res.json();
}

export function getDefaultFogDelays(): Delay[] {
  return DEFAULT_FOG_DELAYS;
}
