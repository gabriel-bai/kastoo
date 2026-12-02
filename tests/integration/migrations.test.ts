import { Pool } from "pg";
import { afterAll, describe, expect, it } from "vitest";
import { runMigrations } from "../../src/db/migrate";
import { testDatabaseUrl } from "./setup/database-url";

const pool = new Pool({ connectionString: testDatabaseUrl(), max: 2 });
afterAll(() => pool.end());

describe("migrations", () => {
  it("installs required extensions", async () => {
    const { rows } = await pool.query<{ extname: string }>("SELECT extname FROM pg_extension");
    const names = rows.map((r) => r.extname);
    expect(names).toEqual(expect.arrayContaining(["citext", "btree_gist", "vector"]));
  });

  it("is idempotent when re-applied", async () => {
    await expect(runMigrations(testDatabaseUrl())).resolves.toBeUndefined();
    const { rows } = await pool.query<{ n: string }>(
      "SELECT count(*)::text AS n FROM drizzle.__drizzle_migrations",
    );
    expect(Number(rows[0]?.n)).toBeGreaterThanOrEqual(1);
  });

  it("supports the exclusion-constraint pattern planned for bookings (btree_gist)", async () => {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `CREATE TEMP TABLE booking_probe (talent uuid, during tstzrange,
           EXCLUDE USING gist (talent WITH =, during WITH &&))`,
      );
      const talent = "00000000-0000-0000-0000-000000000001";
      await client.query(
        "INSERT INTO booking_probe VALUES ($1, tstzrange('2026-01-01 10:00Z','2026-01-01 12:00Z'))",
        [talent],
      );
      await expect(
        client.query(
          "INSERT INTO booking_probe VALUES ($1, tstzrange('2026-01-01 11:00Z','2026-01-01 13:00Z'))",
          [talent],
        ),
      ).rejects.toMatchObject({ code: "23P01" });
    } finally {
      await client.query("ROLLBACK");
      client.release();
    }
  });
});
