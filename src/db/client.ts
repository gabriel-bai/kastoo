import "server-only";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getServerEnv } from "@/config/env";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

declare global {
  // Reuse the pool across hot reloads in development.
  var __kastooPool: Pool | undefined;
}

function createPool(): Pool {
  const env = getServerEnv();
  return new Pool({
    connectionString: env.DATABASE_URL,
    max: env.APP_ENV === "production" ? 10 : 5,
  });
}

const pool = globalThis.__kastooPool ?? createPool();
if (process.env.NODE_ENV !== "production") globalThis.__kastooPool = pool;

export const db: Database = drizzle(pool, { schema });
