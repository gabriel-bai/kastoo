import { isAppError, type ErrorCode, type FieldErrors } from "./errors";
import { logger } from "./logger";

/** Serializable result for Server Actions (no exceptions cross the network boundary). */
export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; code: ErrorCode; message: string; fieldErrors?: FieldErrors };

export async function runAction<T>(
  fn: () => Promise<T>,
  requestId?: string,
): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (error) {
    // Let Next.js control-flow errors (redirect/notFound) propagate.
    if (
      error &&
      typeof error === "object" &&
      "digest" in error &&
      typeof error.digest === "string" &&
      error.digest.startsWith("NEXT_")
    ) {
      throw error;
    }
    if (isAppError(error)) {
      return {
        ok: false,
        code: error.code,
        message: error.message,
        fieldErrors: error.fieldErrors,
      };
    }
    logger.error("Unhandled server action error", { requestId, error });
    return { ok: false, code: "INTERNAL", message: "An unexpected error occurred." };
  }
}
