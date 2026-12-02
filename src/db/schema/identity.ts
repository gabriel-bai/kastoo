import { sql } from "drizzle-orm";
import { check, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createdAt, updatedAt } from "./_shared";
import { user } from "./auth";
import { experienceEnum, staffRoleEnum, userStatusEnum } from "./enums";

/** Kastoo-specific user attributes (Better Auth owns `user`). ADR-0006. */
export const userProfiles = pgTable(
  "user_profiles",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "restrict" }),
    primaryExperience: experienceEnum("primary_experience"),
    locale: text("locale").notNull().default("fr"),
    timezone: text("timezone").notNull().default("Europe/Paris"),
    status: userStatusEnum("status").notNull().default("active"),
    statusReason: text("status_reason"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [check("user_profiles_locale_check", sql`${t.locale} in ('fr', 'en')`)],
);

/** Internal staff roles — global, separate from organization roles (§9.3). */
export const staffMembers = pgTable("staff_members", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "restrict" }),
  role: staffRoleEnum("role").notNull(),
  grantedBy: uuid("granted_by").references(() => user.id, { onDelete: "restrict" }),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: createdAt(),
});
