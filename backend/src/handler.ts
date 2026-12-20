import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import {
  ensureSeeded,
  getRebuild,
  listActivity,
  listDelays,
  listEmployees,
  listShifts,
  logActivity,
  replaceDelays,
  saveRebuild,
} from './db';
import { publishEscalationIfNeeded } from './sns';
import { solveRoster } from './solver';
import { Delay } from './types';

const CORS_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
};

function response(statusCode: number, body: unknown): APIGatewayProxyResult {
  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify(body),
  };
}

export async function handler(
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> {
  if (event.httpMethod === 'OPTIONS') {
    return response(200, { ok: true });
  }

  try {
    await ensureSeeded();

    const path = event.path || '/';
    const method = event.httpMethod || 'GET';

    if (method === 'GET' && path.endsWith('/employees')) {
      const employees = await listEmployees();
      return response(200, employees);
    }

    if (method === 'GET' && path.endsWith('/shifts')) {
      const shifts = await listShifts();
      return response(200, shifts);
    }

    if (method === 'GET' && path.endsWith('/delays')) {
      const delays = await listDelays();
      return response(200, delays);
    }

    if (method === 'GET' && path.endsWith('/activity')) {
      const activity = await listActivity();
      return response(200, activity);
    }

    if (method === 'GET' && path.includes('/rebuild/')) {
      const id = path.split('/rebuild/')[1];
      const result = await getRebuild(id);
      if (!result) {
        return response(404, { error: 'Rebuild run not found' });
      }
      return response(200, result);
    }

    if (method === 'POST' && path.endsWith('/rebuild')) {
      const body = event.body ? JSON.parse(event.body) : {};
      const employees = await listEmployees();
      const shifts = await listShifts();
      let delays: Delay[] = Array.isArray(body.delays)
        ? body.delays
        : await listDelays();

      if (Array.isArray(body.delays)) {
        await replaceDelays(delays);
      }

      const result = solveRoster(employees, shifts, delays);
      await saveRebuild(result);
      await publishEscalationIfNeeded(result);

      const changedCount = result.assignments.filter((a) => a.changed).length;
      await logActivity(
        `Rebuilt roster: ${changedCount} change(s), ${result.uncoveredShifts.length} uncovered.`,
        result.uncoveredShifts.length > 0 ? 'warning' : 'success'
      );

      return response(200, result);
    }

    return response(404, { error: `Route not found: ${method} ${path}` });
  } catch (err) {
    console.error('FogShift Lambda error:', err);
    return response(500, {
      error: err instanceof Error ? err.message : 'Internal server error',
    });
  }
}
