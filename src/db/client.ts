import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getServerEnv } from "@/config/env";
import * as schema from "./schema";
import type { Database } from "./types";

export type { Database };

declare global {
  // Reuse the pool across hot reloads in development.
  var __kastooDb: Database | undefined;
}

/**
 * Lazily created so `next build` never needs database credentials; env is validated on first use
 * (and at server start by src/instrumentation.ts).
 */
export function getDb(): Database {
  if (globalThis.__kastooDb) return globalThis.__kastooDb;
  const env = getServerEnv();
  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: env.APP_ENV === "production" ? 10 : 5,
  });
  const db = drizzle(pool, { schema });
  globalThis.__kastooDb = db;
  return db;
}
