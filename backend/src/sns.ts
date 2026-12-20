import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';
import { RebuildResult } from './types';

const AWS_REGION = process.env.AWS_REGION || 'us-east-1';
const SNS_TOPIC_ARN = process.env.SNS_TOPIC_ARN;

const snsClient = new SNSClient({ region: AWS_REGION });

export async function publishEscalationIfNeeded(
  result: RebuildResult
): Promise<void> {
  if (result.uncoveredShifts.length === 0) {
    return;
  }

  const changedCount = result.assignments.filter((a) => a.changed).length;
  const topReason =
    result.uncoveredShifts[0]?.blockingReasons[0] ||
    'No eligible staff available under rest/seniority rules.';

  const payload = {
    date: result.timestamp.slice(0, 10),
    changesCount: changedCount,
    uncoveredCount: result.uncoveredShifts.length,
    topReason,
    uncoveredShifts: result.uncoveredShifts.map((u) => u.shiftName),
  };

  if (!SNS_TOPIC_ARN) {
    console.log(
      '[FogShift SNS] SNS_TOPIC_ARN not configured. Escalation event logged:',
      JSON.stringify(payload)
    );
    return;
  }

  await snsClient.send(
    new PublishCommand({
      TopicArn: SNS_TOPIC_ARN,
      Subject: `FogShift Alert: ${payload.uncoveredCount} Uncovered Shift(s)`,
      Message: JSON.stringify(payload, null, 2),
    })
  );
}
