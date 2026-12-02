import { sql } from "drizzle-orm";
import { check, date, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "./_shared";
import { user } from "./auth";
import { actorTypeEnum, talentStatusEnum } from "./enums";

/**
 * Talent profile (Slice 1: onboarding core; Slice 2 adds versions, media, taxonomies).
 * `date_of_birth` is private: never exposed publicly (used for the 18+ rule).
 */
export const talentProfiles = pgTable(
  "talent_profiles",
  {
    id: id(),
    userId: uuid("user_id")
      .notNull()
      .unique()
      .references(() => user.id, { onDelete: "restrict" }),
    status: talentStatusEnum("status").notNull().default("draft"),
    displayName: text("display_name"),
    headline: text("headline"),
    bio: text("bio"),
    dateOfBirth: date("date_of_birth", { mode: "string" }),
    city: text("city"),
    countryCode: text("country_code"),
    reviewFeedback: text("review_feedback"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check(
      "talent_profiles_country_check",
      sql`${t.countryCode} is null or ${t.countryCode} ~ '^[A-Z]{2}$'`,
    ),
    check("talent_profiles_headline_len", sql`char_length(${t.headline}) <= 120`),
    check("talent_profiles_bio_len", sql`char_length(${t.bio}) <= 4000`),
    index("talent_profiles_status_idx").on(t.status),
  ],
);

export const talentProfileStatusHistory = pgTable(
  "talent_profile_status_history",
  {
    id: id(),
    talentProfileId: uuid("talent_profile_id")
      .notNull()
      .references(() => talentProfiles.id, { onDelete: "restrict" }),
    fromStatus: talentStatusEnum("from_status"),
    toStatus: talentStatusEnum("to_status").notNull(),
    actorUserId: uuid("actor_user_id").references(() => user.id, { onDelete: "restrict" }),
    actorType: actorTypeEnum("actor_type").notNull(),
    reason: text("reason"),
    createdAt: createdAt(),
  },
  (t) => [index("talent_profile_status_history_idx").on(t.talentProfileId, t.createdAt)],
);
