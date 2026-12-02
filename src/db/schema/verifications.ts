import { index, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "./_shared";
import { user } from "./auth";
import { verificationSourceEnum, verificationStatusEnum, verificationSubjectEnum } from "./enums";

/**
 * Verification records (§2): subject, type, status, source, timestamp, outcome, expiry, reviewer.
 * Also the admin review queue (status = pending, optional assignee).
 */
export const verifications = pgTable(
  "verifications",
  {
    id: id(),
    subjectType: verificationSubjectEnum("subject_type").notNull(),
    subjectId: uuid("subject_id").notNull(),
    type: text("type").notNull(),
    status: verificationStatusEnum("status").notNull().default("pending"),
    source: verificationSourceEnum("source").notNull(),
    /** Structured automated check results; never raw identity documents. */
    checks: jsonb("checks").$type<Record<string, { passed: boolean; detail?: string }>>(),
    reasonCode: text("reason_code"),
    notes: text("notes"),
    assignedTo: uuid("assigned_to").references(() => user.id, { onDelete: "restrict" }),
    reviewerUserId: uuid("reviewer_user_id").references(() => user.id, { onDelete: "restrict" }),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("verifications_queue_idx").on(t.status, t.subjectType, t.createdAt),
    index("verifications_subject_idx").on(t.subjectType, t.subjectId),
  ],
);
