import { Pool } from "pg";
import { runMigrations } from "../../../src/db/migrate";
import { testDatabaseUrl } from "./database-url";

/**
 * Recreates the test database schema from migrations before the integration run.
 * Refuses to run against anything that does not look like a dedicated test database.
 */
export default async function setup(): Promise<void> {
  const url = testDatabaseUrl();
  const pool = new Pool({ connectionString: url, max: 1 });
  try {
    await pool.query("DROP SCHEMA IF EXISTS public CASCADE");
    await pool.query("DROP SCHEMA IF EXISTS drizzle CASCADE");
    await pool.query("CREATE SCHEMA public");
    // Extensions are database-level objects; drop so migration 0000 recreates them in `public`.
    await pool.query("DROP EXTENSION IF EXISTS vector, btree_gist, citext CASCADE");
  } finally {
    await pool.end();
  }
  await runMigrations(url);
}
