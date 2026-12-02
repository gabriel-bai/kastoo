import type { Db } from "../../db/types";
import { auditLogs, outboxEvents } from "../../db/schema";
import { redact } from "../../lib/logger";

export interface AuditEntry {
  actorUserId: string | null;
  actorType: "user" | "staff" | "system";
  action: string;
  subjectType: string;
  subjectId: string;
  organizationId?: string | null;
  reason?: string | null;
  metadata?: Record<string, unknown>;
  requestId?: string | null;
}

/** Append an audit record. Metadata is redacted before storage. */
export async function recordAudit(db: Db, entry: AuditEntry): Promise<void> {
  await db.insert(auditLogs).values({
    ...entry,
    organizationId: entry.organizationId ?? null,
    reason: entry.reason ?? null,
    requestId: entry.requestId ?? null,
    metadata: entry.metadata ? (redact(entry.metadata) as Record<string, unknown>) : null,
  });
}

/** Transactional outbox: call inside the same transaction as the state change. */
export async function enqueueEvent(
  db: Db,
  event: {
    type: string;
    aggregateType: string;
    aggregateId: string;
    payload: Record<string, unknown>;
  },
): Promise<void> {
  await db.insert(outboxEvents).values(event);
}
