import { pgEnum } from "drizzle-orm/pg-core";

export const experienceEnum = pgEnum("experience", ["talent", "company"]);
export const userStatusEnum = pgEnum("user_status", ["active", "suspended", "closed"]);
export const staffRoleEnum = pgEnum("staff_role", [
  "super_admin",
  "support",
  "finance",
  "trust_safety",
  "moderator",
]);
export const actorTypeEnum = pgEnum("actor_type", ["user", "staff", "system"]);

export const talentStatusEnum = pgEnum("talent_profile_status", [
  "draft",
  "submitted",
  "under_review",
  "changes_requested",
  "approved",
  "rejected",
  "suspended",
  "archived",
]);

export const companyVerificationStatusEnum = pgEnum("company_verification_status", [
  "unverified",
  "pending",
  "verified",
  "restricted",
]);

export const companySizeEnum = pgEnum("company_size", [
  "solo",
  "2_10",
  "11_50",
  "51_250",
  "251_1000",
  "1000_plus",
]);

export const verificationSubjectEnum = pgEnum("verification_subject", [
  "talent_profile",
  "organization",
  "professional_status",
]);
export const verificationStatusEnum = pgEnum("verification_status", [
  "pending",
  "approved",
  "changes_requested",
  "rejected",
  "expired",
]);
export const verificationSourceEnum = pgEnum("verification_source", [
  "manual_review",
  "automated_check",
  "insee_sirene",
  "stripe",
]);

export const emailDeliveryStatusEnum = pgEnum("email_delivery_status", [
  "queued",
  "sent",
  "failed",
  "captured",
]);
