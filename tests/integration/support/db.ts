import { randomUUID } from "node:crypto";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../../../src/db/schema";
import type { Database } from "../../../src/db/types";
import { loadActor } from "../../../src/modules/auth/authorize";
import type { StaffRole } from "../../../src/modules/auth/permissions";
import { onOrganizationCreated } from "../../../src/modules/organizations/service";
import type { ServiceContext } from "../../../src/modules/platform/context";
import { testDatabaseUrl } from "../setup/database-url";

/** Synthetic test data only (TESTING.md). */
export function createTestDb() {
  const pool = new Pool({ connectionString: testDatabaseUrl(), max: 5 });
  const db: Database = drizzle(pool, { schema });
  return { db, pool };
}

export async function createUser(
  db: Database,
  opts: {
    name?: string;
    emailVerified?: boolean;
    twoFactorEnabled?: boolean;
    staffRole?: StaffRole;
    status?: "active" | "suspended";
  } = {},
) {
  const id = randomUUID();
  const now = new Date();
  await db.insert(schema.user).values({
    id,
    name: opts.name ?? "Test User",
    email: `user-${id}@example.test`,
    emailVerified: opts.emailVerified ?? true,
    twoFactorEnabled: opts.twoFactorEnabled ?? false,
    createdAt: now,
    updatedAt: now,
  });
  await db.insert(schema.userProfiles).values({ userId: id, status: opts.status ?? "active" });
  if (opts.staffRole)
    await db.insert(schema.staffMembers).values({ userId: id, role: opts.staffRole });
  return id;
}

export async function createOrganization(db: Database, ownerId: string, name = "Acme Beauty") {
  const id = randomUUID();
  await db
    .insert(schema.organization)
    .values({ id, name, slug: `acme-${id.slice(0, 8)}`, createdAt: new Date() });
  await db
    .insert(schema.member)
    .values({ organizationId: id, userId: ownerId, role: "owner", createdAt: new Date() });
  await onOrganizationCreated(db, { organizationId: id, userId: ownerId });
  return id;
}

export async function addMember(
  db: Database,
  organizationId: string,
  userId: string,
  role: string,
) {
  await db.insert(schema.member).values({ organizationId, userId, role, createdAt: new Date() });
}

export async function ctxFor(
  db: Database,
  userId: string,
  staffMfaRequired = false,
): Promise<ServiceContext> {
  const actor = await loadActor(db, userId);
  if (!actor) throw new Error("no such user");
  return { db, actor, staffMfaRequired, requestId: "test" };
}

export const VALID_SIREN = "732829320"; // synthetic, Luhn-valid
export const VALID_SIRET = "73282932000074"; // synthetic, Luhn-valid, prefix = SIREN
