import { AuditLog } from '../models/audit.model';

export async function logAudit(input: {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  meta?: Record<string, unknown>;
  ip?: string;
}) {
  try {
    await AuditLog.create({
      actor: input.actorId || null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      meta: input.meta ?? {},
      ip: input.ip,
    });
  } catch (error) {
    console.error('[audit] Failed to write audit log:', (error as Error).message);
  }
}
