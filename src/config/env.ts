import { z } from "zod";

/**
 * Server environment schema (master spec §11.3).
 * Names follow the SDKs actually installed; providers not yet integrated are optional and
 * are made required by their slice when the integration ships.
 *
 * Pure module (no `server-only`) so it can be unit-tested; never import it from client code.
 */

const appEnv = z.enum(["development", "test", "staging", "production"]);
export type AppEnv = z.infer<typeof appEnv>;

const optionalString = z
  .string()
  .trim()
  .min(1)
  .optional()
  .or(z.literal("").transform(() => undefined));

export const serverEnvSchema = z
  .object({
    APP_ENV: appEnv.default("development"),
    APP_URL: z.url(),

    DATABASE_URL: z.string().startsWith("postgres"),
    /** Direct (unpooled) connection for migrations; defaults to DATABASE_URL. */
    DATABASE_URL_UNPOOLED: z.string().startsWith("postgres").optional(),

    BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
    BETTER_AUTH_URL: z.url(),

    // Email (Resend) — required in staging/production, see refinement below.
    RESEND_API_KEY: optionalString,
    EMAIL_FROM: optionalString,

    // OAuth providers (OD-10) — enabled only when both id and secret are present.
    GOOGLE_CLIENT_ID: optionalString,
    GOOGLE_CLIENT_SECRET: optionalString,

    // Later slices (declared now so .env.example is complete).
    STRIPE_SECRET_KEY: optionalString,
    STRIPE_WEBHOOK_SECRET: optionalString,
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: optionalString,
    R2_ACCOUNT_ID: optionalString,
    R2_ACCESS_KEY_ID: optionalString,
    R2_SECRET_ACCESS_KEY: optionalString,
    R2_BUCKET: optionalString,
    TRIGGER_SECRET_KEY: optionalString,
    ABLY_API_KEY: optionalString,
    SENTRY_DSN: optionalString,
    NEXT_PUBLIC_POSTHOG_KEY: optionalString,
    NEXT_PUBLIC_POSTHOG_HOST: optionalString,
    /** Base64-encoded 32-byte key for encrypting integration tokens (Slice 2/9). */
    APP_ENCRYPTION_KEY: optionalString,
  })
  .superRefine((env, ctx) => {
    const isProd = env.APP_ENV === "production";
    const isDeployed = env.APP_ENV === "production" || env.APP_ENV === "staging";

    // Never use live payment keys outside production (spec §9.5).
    if (!isProd) {
      for (const key of ["STRIPE_SECRET_KEY", "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY"] as const) {
        const value = env[key];
        if (value && /^(sk|pk|rk)_live_/.test(value)) {
          ctx.addIssue({
            code: "custom",
            path: [key],
            message: `Live Stripe keys are forbidden when APP_ENV=${env.APP_ENV}`,
          });
        }
      }
    }
    if (isProd && env.STRIPE_SECRET_KEY?.startsWith("sk_test_")) {
      ctx.addIssue({
        code: "custom",
        path: ["STRIPE_SECRET_KEY"],
        message: "Test Stripe keys are not allowed in production",
      });
    }
    if (isDeployed) {
      if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
        ctx.addIssue({
          code: "custom",
          path: ["RESEND_API_KEY"],
          message: "RESEND_API_KEY and EMAIL_FROM are required in staging/production",
        });
      }
      if (!env.APP_URL.startsWith("https://")) {
        ctx.addIssue({ code: "custom", path: ["APP_URL"], message: "APP_URL must use https" });
      }
    }
    if (Boolean(env.GOOGLE_CLIENT_ID) !== Boolean(env.GOOGLE_CLIENT_SECRET)) {
      ctx.addIssue({
        code: "custom",
        path: ["GOOGLE_CLIENT_ID"],
        message: "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be set together",
      });
    }
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export class EnvValidationError extends Error {
  constructor(public readonly issues: string[]) {
    super(`Invalid environment configuration:\n- ${issues.join("\n- ")}`);
    this.name = "EnvValidationError";
  }
}

/** Parse an env record. Error messages name variables but never echo values. */
export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(source);
  if (!result.success) {
    throw new EnvValidationError(
      result.error.issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`),
    );
  }
  return result.data;
}

let cached: ServerEnv | undefined;

/** Memoized server env. Called at startup by `src/instrumentation.ts` and lazily by modules. */
export function getServerEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}
