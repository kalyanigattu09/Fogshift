import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  ScanCommand,
  DeleteCommand,
} from '@aws-sdk/lib-dynamodb';
import {
  ActivityItem,
  Delay,
  Employee,
  RebuildResult,
  Shift,
} from './types';
import { DEFAULT_FOG_DELAYS, SEED_EMPLOYEES, SEED_SHIFTS } from './seed';

const TABLE_NAME = process.env.TABLE_NAME || 'FogShiftTable';
const AWS_REGION = process.env.AWS_REGION || 'us-east-1';

const client = new DynamoDBClient({ region: AWS_REGION });
export const docClient = DynamoDBDocumentClient.from(client);

let seeded = false;

export async function ensureSeeded(): Promise<void> {
  if (seeded) return;
  const existing = await listEmployees();
  if (existing.length === 0) {
    await seedDatabase();
  }
  seeded = true;
}

export async function seedDatabase(): Promise<void> {
  for (const emp of SEED_EMPLOYEES) {
    await docClient.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: { pk: `EMPLOYEE#${emp.id}`, sk: 'PROFILE', ...emp },
      })
    );
  }
  for (const shift of SEED_SHIFTS) {
    await docClient.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: { pk: `SHIFT#${shift.id}`, sk: 'SHIFT', ...shift },
      })
    );
  }
  for (const delay of DEFAULT_FOG_DELAYS) {
    await docClient.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: { pk: `DELAY#${delay.id}`, sk: 'DELAY', ...delay },
      })
    );
  }
  await logActivity('Seeded 12 employees, 6 shifts, and 5 fog delays.', 'info');
}

export async function listEmployees(): Promise<Employee[]> {
  const res = await docClient.send(
    new ScanCommand({
      TableName: TABLE_NAME,
      FilterExpression: 'begins_with(pk, :prefix) AND sk = :sk',
      ExpressionAttributeValues: { ':prefix': 'EMPLOYEE#', ':sk': 'PROFILE' },
    })
  );
  return (res.Items as Employee[]) || [];
}

export async function listShifts(): Promise<Shift[]> {
  const res = await docClient.send(
    new ScanCommand({
      TableName: TABLE_NAME,
      FilterExpression: 'begins_with(pk, :prefix) AND sk = :sk',
      ExpressionAttributeValues: { ':prefix': 'SHIFT#', ':sk': 'SHIFT' },
    })
  );
  return (res.Items as Shift[]) || [];
}

export async function listDelays(): Promise<Delay[]> {
  const res = await docClient.send(
    new ScanCommand({
      TableName: TABLE_NAME,
      FilterExpression: 'begins_with(pk, :prefix) AND sk = :sk',
      ExpressionAttributeValues: { ':prefix': 'DELAY#', ':sk': 'DELAY' },
    })
  );
  return (res.Items as Delay[]) || [];
}

export async function replaceDelays(delays: Delay[]): Promise<void> {
  const existing = await listDelays();
  for (const d of existing) {
    await docClient.send(
      new DeleteCommand({
        TableName: TABLE_NAME,
        Key: { pk: `DELAY#${d.id}`, sk: 'DELAY' },
      })
    );
  }
  for (const d of delays) {
    await docClient.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: { pk: `DELAY#${d.id}`, sk: 'DELAY', ...d },
      })
    );
  }
}

export async function saveRebuild(result: RebuildResult): Promise<void> {
  await docClient.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: { pk: `REBUILD#${result.id}`, sk: 'RESULT', ...result },
    })
  );
}

export async function getRebuild(id: string): Promise<RebuildResult | null> {
  const res = await docClient.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: { pk: `REBUILD#${id}`, sk: 'RESULT' },
    })
  );
  return (res.Item as RebuildResult) || null;
}

export async function logActivity(
  message: string,
  type: ActivityItem['type'] = 'info'
): Promise<void> {
  const timestamp = new Date().toISOString();
  await docClient.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: {
        pk: 'ACTIVITY',
        sk: timestamp,
        id: `act-${Date.now()}`,
        timestamp,
        message,
        type,
      },
    })
  );
}

export async function listActivity(): Promise<ActivityItem[]> {
  const res = await docClient.send(
    new ScanCommand({
      TableName: TABLE_NAME,
      FilterExpression: 'pk = :pk',
      ExpressionAttributeValues: { ':pk': 'ACTIVITY' },
    })
  );
  const items = (res.Items as ActivityItem[]) || [];
  return items.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 20);
}
