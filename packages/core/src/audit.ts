import { prisma } from '@aranya/db';

export async function logAudit(params: {
  branchId?: string;
  userId: string;
  module: string;
  action: string;
  entity: string;
  entityId?: string;
  details?: Record<string, unknown> | string;
}) {
  const detailsStr =
    typeof params.details === 'string'
      ? params.details
      : params.details
        ? JSON.stringify(params.details)
        : undefined;

  return prisma.auditLog.create({
    data: {
      branchId: params.branchId,
      userId: params.userId,
      module: params.module,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId,
      details: detailsStr,
    },
  });
}
