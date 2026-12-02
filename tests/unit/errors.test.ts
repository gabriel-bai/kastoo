import { describe, expect, it } from "vitest";
import { AppError, ERROR_STATUS, fieldErrorsFromIssues, toErrorBody } from "@/lib/errors";

describe("errors", () => {
  it("maps codes to the statuses of spec §9.4", () => {
    expect(ERROR_STATUS).toMatchObject({
      INVALID_INPUT: 400,
      UNAUTHENTICATED: 401,
      FORBIDDEN: 403,
      NOT_FOUND: 404,
      CONFLICT: 409,
      BUSINESS_RULE_VIOLATION: 422,
      RATE_LIMITED: 429,
      DEPENDENCY_UNAVAILABLE: 503,
    });
  });

  it("serializes app errors with requestId and field errors", () => {
    const err = new AppError("INVALID_INPUT", "Invalid", { fieldErrors: { email: ["Required"] } });
    expect(toErrorBody(err, "req-1")).toEqual({
      status: 400,
      body: {
        error: {
          code: "INVALID_INPUT",
          message: "Invalid",
          requestId: "req-1",
          fieldErrors: { email: ["Required"] },
        },
      },
    });
  });

  it("never leaks unknown error details", () => {
    const { status, body } = toErrorBody(new Error("password=hunter2 at db.ts:12"), "req-2");
    expect(status).toBe(500);
    expect(JSON.stringify(body)).not.toContain("hunter2");
  });

  it("groups issues by path", () => {
    expect(
      fieldErrorsFromIssues([
        { path: ["a", 0], message: "x" },
        { path: ["a", 0], message: "y" },
        { path: [], message: "z" },
      ]),
    ).toEqual({ "a.0": ["x", "y"], _: ["z"] });
  });
});
