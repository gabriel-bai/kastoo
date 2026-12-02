import { randomUUID } from "node:crypto";

export const REQUEST_ID_HEADER = "x-request-id";

/** Accept a well-formed inbound id (from the edge) or mint a new one. */
export function resolveRequestId(inbound: string | null | undefined): string {
  return inbound && /^[A-Za-z0-9._-]{8,128}$/.test(inbound) ? inbound : randomUUID();
}
