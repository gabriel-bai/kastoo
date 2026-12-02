import type { Db } from "../../db/types";
import type { StaffRole } from "../auth/permissions";

/** Authenticated actor, always re-loaded from the database (never trusted from the client). */
export interface Actor {
  userId: string;
  email: string;
  name: string;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  status: "active" | "suspended" | "closed";
  staffRole: StaffRole | null;
}

export interface ServiceContext {
  db: Db;
  actor: Actor;
  requestId?: string;
  /** Staff actions require MFA in staging/production (§9.3). */
  staffMfaRequired: boolean;
}
