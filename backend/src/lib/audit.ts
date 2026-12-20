import type { Prisma } from "@/generated/prisma/client.js";

interface AuditEntry {
  actorUserId: string;
  action: string;
  entityType: string;
  entityId?: string;
  institutionId?: string;
  metadata?: Prisma.InputJsonObject;
}

/** Pass the transaction client, so the change and its audit row are saved together. */
export const recordAudit = async (tx: Prisma.TransactionClient, entry: AuditEntry) => {
  await tx.auditLog.create({ data: entry });
};
