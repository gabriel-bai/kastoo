import { runMigrations } from "../../../src/db/migrate";

/** Applies migrations (non-destructive) to the E2E database before the web server starts. */
export default async function globalSetup(): Promise<void> {
  const url =
    process.env.DATABASE_URL_TEST ?? "postgres://postgres:postgres@localhost:5432/kastoo_test";
  await runMigrations(url);
}
