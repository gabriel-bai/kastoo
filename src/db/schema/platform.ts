import { index, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createdAt, id } from "./_shared";
import { organization, user } from "./auth";
import { actorTypeEnum, emailDeliveryStatusEnum } from "./enums";

/** Append-only audit log (DB trigger forbids UPDATE/DELETE). Metadata must be pre-redacted. */
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: id(),
    actorUserId: uuid("actor_user_id").references(() => user.id, { onDelete: "restrict" }),
    actorType: actorTypeEnum("actor_type").notNull(),
    action: text("action").notNull(),
    subjectType: text("subject_type").notNull(),
    subjectId: text("subject_id").notNull(),
    organizationId: uuid("organization_id").references(() => organization.id, {
      onDelete: "restrict",
    }),
    reason: text("reason"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    requestId: text("request_id"),
    createdAt: createdAt(),
  },
  (t) => [
    index("audit_logs_subject_idx").on(t.subjectType, t.subjectId, t.createdAt),
    index("audit_logs_org_idx").on(t.organizationId, t.createdAt),
    index("audit_logs_actor_idx").on(t.actorUserId, t.createdAt),
  ],
);

/** Transactional outbox (§9.1): written in the same transaction as the state change. */
export const outboxEvents = pgTable(
  "outbox_events",
  {
    id: id(),
    type: text("type").notNull(),
    aggregateType: text("aggregate_type").notNull(),
    aggregateId: text("aggregate_id").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    availableAt: timestamp("available_at", { withTimezone: true }).notNull().defaultNow(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    attempts: integer("attempts").notNull().default(0),
    lastError: text("last_error"),
    createdAt: createdAt(),
  },
  (t) => [index("outbox_events_pending_idx").on(t.processedAt, t.availableAt)],
);

/** Email delivery tracking. `captured_body` is only filled by the dev/test capture transport. */
export const emailDeliveries = pgTable(
  "email_deliveries",
  {
    id: id(),
    toAddress: text("to_address").notNull(),
    template: text("template").notNull(),
    locale: text("locale").notNull(),
    subject: text("subject").notNull(),
    status: emailDeliveryStatusEnum("status").notNull().default("queued"),
    provider: text("provider").notNull(),
    providerMessageId: text("provider_message_id"),
    error: text("error"),
    capturedBody: text("captured_body"),
    createdAt: createdAt(),
  },
  (t) => [index("email_deliveries_to_idx").on(t.toAddress, t.createdAt)],
);
