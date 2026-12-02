import "server-only";
import { getServerEnv } from "@/config/env";
import { getDb } from "@/db/client";
import { buildAuth } from "./factory";

let instance: ReturnType<typeof buildAuth> | undefined;

/** The application's Better Auth instance (created on first use, not at build time). */
export function getAuth() {
  instance ??= buildAuth(getDb(), getServerEnv());
  return instance;
}
