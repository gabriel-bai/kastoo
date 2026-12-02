import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getServerEnv } from "@/config/env";
import { getDb } from "@/db/client";
import { REQUEST_ID_HEADER, resolveRequestId } from "@/lib/request-id";
import type { ServiceContext } from "@/modules/platform/context";
import { loadActor } from "./authorize";
import { getAuth } from "./server";

/** Validated session for this request (deduplicated per render). */
export const getSession = cache(async () => getAuth().api.getSession({ headers: await headers() }));

/** Service context with the actor re-loaded from PostgreSQL, or null when signed out. */
export const getServiceContext = cache(async (): Promise<ServiceContext | null> => {
  const session = await getSession();
  if (!session) return null;
  const db = getDb();
  const actor = await loadActor(db, session.user.id);
  if (!actor) return null;
  const env = getServerEnv();
  const headerStore = await headers();
  return {
    db,
    actor,
    requestId: resolveRequestId(headerStore.get(REQUEST_ID_HEADER)),
    staffMfaRequired: env.APP_ENV === "production" || env.APP_ENV === "staging",
  };
});

/** Require a signed-in user; otherwise redirect to sign-in and come back afterwards. */
export async function requireServiceContext(nextPath: string): Promise<ServiceContext> {
  const ctx = await getServiceContext();
  if (!ctx) redirect(`/sign-in?next=${encodeURIComponent(nextPath)}`);
  return ctx;
}
