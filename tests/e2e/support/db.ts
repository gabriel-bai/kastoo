import { Pool } from "pg";

/** Direct test-database access for E2E plumbing (captured emails, staff bootstrap). Test-only. */
const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL_TEST ?? "postgres://postgres:postgres@localhost:5432/kastoo_test",
  max: 2,
});

export async function capturedLink(email: string, template: string): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt++) {
    const { rows } = await pool.query<{ captured_body: string }>(
      `select captured_body from email_deliveries where to_address = $1 and template = $2 order by created_at desc limit 1`,
      [email.toLowerCase(), template],
    );
    const match = rows[0]?.captured_body.match(/https?:\/\/\S+/);
    if (match) return match[0];
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`No captured ${template} email for ${email}`);
}

export async function grantStaff(email: string, role: string): Promise<void> {
  await pool.query(
    `insert into staff_members (user_id, role) select id, $2::staff_role from "user" where email = $1
     on conflict (user_id) do update set role = excluded.role, revoked_at = null`,
    [email.toLowerCase(), role],
  );
}
