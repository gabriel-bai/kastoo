/**
 * Centralized error model (master spec §9.4).
 * Services throw `AppError`; route handlers / server actions convert them with `toErrorBody`.
 */

export const ERROR_STATUS = {
  INVALID_INPUT: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INVALID_TRANSITION: 409,
  CAPACITY_EXCEEDED: 409,
  BOOKING_OVERLAP: 409,
  IDEMPOTENCY_MISMATCH: 409,
  BUSINESS_RULE_VIOLATION: 422,
  VERIFICATION_REQUIRED: 422,
  RATE_LIMITED: 429,
  DEPENDENCY_UNAVAILABLE: 503,
  INTERNAL: 500,
} as const;

export type ErrorCode = keyof typeof ERROR_STATUS;
export type FieldErrors = Record<string, string[]>;

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly fieldErrors?: FieldErrors;
  /** Safe to show to end users. Internal details go in `cause`, never in `message`. */
  constructor(
    code: ErrorCode,
    message: string,
    options?: { fieldErrors?: FieldErrors; cause?: unknown },
  ) {
    super(message, { cause: options?.cause });
    this.name = "AppError";
    this.code = code;
    this.status = ERROR_STATUS[code];
    this.fieldErrors = options?.fieldErrors;
  }
}

export const isAppError = (value: unknown): value is AppError => value instanceof AppError;

export interface ErrorBody {
  error: { code: ErrorCode; message: string; requestId: string; fieldErrors?: FieldErrors };
}

/** Converts any thrown value into a safe response body. Unknown errors never leak details. */
export function toErrorBody(
  error: unknown,
  requestId: string,
): { status: number; body: ErrorBody } {
  if (isAppError(error)) {
    return {
      status: error.status,
      body: {
        error: {
          code: error.code,
          message: error.message,
          requestId,
          ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}),
        },
      },
    };
  }
  return {
    status: 500,
    body: { error: { code: "INTERNAL", message: "An unexpected error occurred.", requestId } },
  };
}

/** Build field errors from a Zod-like issue list. */
export function fieldErrorsFromIssues(
  issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }>,
): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of issues) {
    const key = issue.path.map(String).join(".") || "_";
    (out[key] ??= []).push(issue.message);
  }
  return out;
}
