import { prisma } from '@aranya/db';
import { EVENT_SCHEMAS, type EventPayload, type EventType } from './contracts';

export async function emitOutboxEvent<T extends EventType>(
  branchId: string,
  eventType: T,
  payload: EventPayload<T>
) {
  const validated = EVENT_SCHEMAS[eventType].parse(payload);
  return prisma.outboxEvent.create({
    data: {
      branchId,
      eventType,
      payload: JSON.stringify(validated),
      status: 'PENDING',
    },
  });
}

export async function runIdempotentConsumer(
  eventId: string,
  consumerName: string,
  handler: () => Promise<void>
): Promise<boolean> {
  const existing = await prisma.processedEvent.findUnique({
    where: { eventId_consumerName: { eventId, consumerName } },
  });
  if (existing) return false;

  await handler();

  await prisma.processedEvent.create({
    data: { eventId, consumerName },
  });
  return true;
}
