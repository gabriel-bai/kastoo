import { sql } from "drizzle-orm";
import { check, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "./_shared";
import { organization, user } from "./auth";
import { actorTypeEnum, companySizeEnum, companyVerificationStatusEnum } from "./enums";

/** Company workspace business data (Better Auth owns `organization`). */
export const organizationProfiles = pgTable(
  "organization_profiles",
  {
    organizationId: uuid("organization_id")
      .primaryKey()
      .references(() => organization.id, { onDelete: "restrict" }),
    verificationStatus: companyVerificationStatusEnum("verification_status")
      .notNull()
      .default("unverified"),
    legalName: text("legal_name"),
    siren: text("siren"),
    siret: text("siret"),
    industry: text("industry"),
    size: companySizeEnum("size"),
    website: text("website"),
    description: text("description"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check(
      "organization_profiles_siren_format",
      sql`${t.siren} is null or ${t.siren} ~ '^[0-9]{9}$'`,
    ),
    check(
      "organization_profiles_siret_format",
      sql`${t.siret} is null or ${t.siret} ~ '^[0-9]{14}$'`,
    ),
    check(
      "organization_profiles_siret_matches_siren",
      sql`${t.siret} is null or ${t.siren} is not null and left(${t.siret}, 9) = ${t.siren}`,
    ),
    index("organization_profiles_siren_idx").on(t.siren),
    index("organization_profiles_status_idx").on(t.verificationStatus),
  ],
);

export const organizationStatusHistory = pgTable(
  "organization_status_history",
  {
    id: id(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "restrict" }),
    fromStatus: companyVerificationStatusEnum("from_status"),
    toStatus: companyVerificationStatusEnum("to_status").notNull(),
    actorUserId: uuid("actor_user_id").references(() => user.id, { onDelete: "restrict" }),
    actorType: actorTypeEnum("actor_type").notNull(),
    reason: text("reason"),
    createdAt: createdAt(),
  },
  (t) => [index("organization_status_history_org_idx").on(t.organizationId, t.createdAt)],
);
