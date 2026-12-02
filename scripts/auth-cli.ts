/**
 * Entry point for the Better Auth CLI only (`pnpm auth:generate`): builds the auth config with
 * inert dependencies so the schema generator can read plugins/options. Never used at runtime.
 */
import { drizzle } from "drizzle-orm/node-postgres";
import { createAuth } from "../src/modules/auth/config";

export const auth = createAuth({
  db: drizzle.mock(),
  env: {
    APP_ENV: "development",
    APP_URL: "http://localhost:3000",
    BETTER_AUTH_URL: "http://localhost:3000",
    BETTER_AUTH_SECRET: "cli-schema-generation-only-0000000000",
    GOOGLE_CLIENT_ID: undefined,
    GOOGLE_CLIENT_SECRET: undefined,
  },
  sendEmail: async () => {
    throw new Error("not available in CLI");
  },
  orgHooks: {
    onOrganizationCreated: async () => {},
    countOwners: async () => 0,
  },
});
