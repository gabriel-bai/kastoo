import { describe, expect, it } from "vitest";
import { EnvValidationError, parseServerEnv } from "@/config/env";

const base = {
  APP_ENV: "development",
  APP_URL: "http://localhost:3000",
  DATABASE_URL: "postgres://u:p@localhost:5432/db",
  BETTER_AUTH_SECRET: "x".repeat(32),
  BETTER_AUTH_URL: "http://localhost:3000",
};

describe("server env validation", () => {
  it("accepts a minimal development configuration", () => {
    expect(parseServerEnv(base).APP_ENV).toBe("development");
  });

  it("rejects missing required variables without echoing values", () => {
    try {
      parseServerEnv({ ...base, BETTER_AUTH_SECRET: "short-secret-value" });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(EnvValidationError);
      expect((error as Error).message).toContain("BETTER_AUTH_SECRET");
      expect((error as Error).message).not.toContain("short-secret-value");
    }
  });

  it("forbids live Stripe keys outside production (spec §9.5)", () => {
    for (const appEnv of ["development", "test", "staging"]) {
      expect(() =>
        parseServerEnv({
          ...base,
          APP_ENV: appEnv,
          APP_URL: "https://x.test",
          BETTER_AUTH_URL: "https://x.test",
          RESEND_API_KEY: "re_x",
          EMAIL_FROM: "a@x.test",
          STRIPE_SECRET_KEY: "sk_live_abc",
        }),
      ).toThrow(/Live Stripe keys/);
    }
  });

  it("forbids test Stripe keys in production and requires email + https", () => {
    expect(() =>
      parseServerEnv({ ...base, APP_ENV: "production", STRIPE_SECRET_KEY: "sk_test_abc" }),
    ).toThrow(/STRIPE_SECRET_KEY[\s\S]*RESEND_API_KEY[\s\S]*APP_URL/);
  });

  it("requires OAuth credentials in pairs", () => {
    expect(() => parseServerEnv({ ...base, GOOGLE_CLIENT_ID: "id" })).toThrow(/GOOGLE_CLIENT_ID/);
  });

  it("treats empty strings as unset", () => {
    expect(parseServerEnv({ ...base, RESEND_API_KEY: "" }).RESEND_API_KEY).toBeUndefined();
  });
});
