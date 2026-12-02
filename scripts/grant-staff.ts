/**
 * Grant an internal staff role to an existing, email-verified user (bootstrap the first admin).
 * Usage: DATABASE_URL=... pnpm staff:grant <email> <role>
 * Roles: super_admin | support | finance | trust_safety | moderator. Writes an audit record.
 */
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "../src/db/schema";
import { STAFF_ROLES, type StaffRole } from "../src/modules/auth/permissions";

const [email, role] = process.argv.slice(2);
if (!email || !role || !(STAFF_ROLES as readonly string[]).includes(role)) {
  console.error(`Usage: pnpm staff:grant <email> <${STAFF_ROLES.join("|")}>`);
  process.exit(1);
}
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is required");
  process.exit(1);
}
const pool = new Pool({ connectionString: url, max: 1 });
const db = drizzle(pool, { schema });
try {
  const [found] = await db
    .select()
    .from(schema.user)
    .where(eq(schema.user.email, email.toLowerCase()));
  if (!found) throw new Error("No user with this email");
  if (!found.emailVerified) throw new Error("User must verify their email first");
  await db.transaction(async (tx) => {
    await tx
      .insert(schema.staffMembers)
      .values({ userId: found.id, role: role as StaffRole })
      .onConflictDoUpdate({
        target: schema.staffMembers.userId,
        set: { role: role as StaffRole, revokedAt: null },
      });
    await tx.insert(schema.auditLogs).values({
      actorUserId: null,
      actorType: "system",
      action: "staff.granted",
      subjectType: "user",
      subjectId: found.id,
      reason: "cli bootstrap",
      metadata: { role },
    });
  });
  console.log(`Granted ${role} to ${found.id}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
