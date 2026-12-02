import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { organization, twoFactor } from "better-auth/plugins";
import type { ServerEnv } from "../../config/env";
import type { EmailSender } from "../../integrations/email/sender";
import { LOCALE_COOKIE, resolveLocale } from "../../i18n/config";
import { ac, orgRoles, parseRoles } from "./permissions";

/**
 * Better Auth configuration factory (ADR-0003). Kept free of `server-only` and path aliases so
 * the Better Auth CLI (`pnpm auth:generate`) can load it; the app instance lives in `server.ts`.
 */

export interface AuthOrgHooks {
  /** Creates the company profile (status `unverified`), history and audit rows. */
  onOrganizationCreated(input: { organizationId: string; userId: string }): Promise<void>;
  /** Number of members holding the `owner` role in an organization. */
  countOwners(organizationId: string): Promise<number>;
}

export interface AuthDeps {
  // The adapter accepts any Drizzle database; typed loosely to keep this module CLI-loadable.
  db: Parameters<typeof drizzleAdapter>[0];
  schema?: Record<string, unknown>;
  env: Pick<
    ServerEnv,
    | "APP_ENV"
    | "APP_URL"
    | "BETTER_AUTH_URL"
    | "BETTER_AUTH_SECRET"
    | "GOOGLE_CLIENT_ID"
    | "GOOGLE_CLIENT_SECRET"
  >;
  sendEmail: EmailSender;
  orgHooks: AuthOrgHooks;
  /** `nextCookies()` needs a Next.js request scope; integration tests run without one. */
  withNextCookies?: boolean;
}

/** Invitation lifetime: 7 days (spec: invitations expire; value configurable). */
export const INVITATION_EXPIRES_IN_SECONDS = 60 * 60 * 24 * 7;
export const MIN_PASSWORD_LENGTH = 12;

function localeFromRequest(request: Request | undefined) {
  const cookieHeader = request?.headers.get("cookie") ?? "";
  const cookie = cookieHeader
    .split(";")
    .map((c) => c.trim().split("="))
    .find(([name]) => name === LOCALE_COOKIE)?.[1];
  return resolveLocale({ cookie, acceptLanguage: request?.headers.get("accept-language") });
}

export function createAuth(deps: AuthDeps) {
  const { env } = deps;
  const isDeployed = env.APP_ENV === "production" || env.APP_ENV === "staging";

  return betterAuth({
    appName: "kastoo",
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.APP_URL],
    database: drizzleAdapter(deps.db, { provider: "pg", schema: deps.schema }),
    advanced: {
      database: { generateId: "uuid" },
      useSecureCookies: isDeployed,
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: MIN_PASSWORD_LENGTH,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }, request) => {
        await deps.sendEmail({
          to: user.email,
          template: "reset-password",
          locale: localeFromRequest(request),
          url,
        });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }, request) => {
        await deps.sendEmail({
          to: user.email,
          template: "verify-email",
          locale: localeFromRequest(request),
          url,
        });
      },
    },
    socialProviders:
      env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? { google: { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET } }
        : {},
    rateLimit: {
      enabled: env.APP_ENV !== "test",
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 60, max: 5 },
        "/request-password-reset": { window: 300, max: 3 },
        "/send-verification-email": { window: 300, max: 3 },
      },
    },
    plugins: [
      organization({
        ac,
        roles: orgRoles,
        creatorRole: "owner",
        invitationExpiresIn: INVITATION_EXPIRES_IN_SECONDS,
        cancelPendingInvitationsOnReInvite: true,
        requireEmailVerificationOnInvitation: true,
        disableOrganizationDeletion: true, // deletion is a reviewed, audited flow (retention rules)
        async sendInvitationEmail(data, request) {
          await deps.sendEmail({
            to: data.email,
            template: "org-invitation",
            locale: localeFromRequest(request),
            url: `${env.APP_URL}/invitations/${data.id}`,
            vars: {
              org: data.organization.name,
              inviter: data.inviter.user.name,
              role: data.role,
            },
          });
        },
        organizationHooks: {
          afterCreateOrganization: async ({ organization: org, user }) => {
            await deps.orgHooks.onOrganizationCreated({ organizationId: org.id, userId: user.id });
          },
          beforeRemoveMember: async ({ member, organization: org }) => {
            if (parseRoles(member.role).includes("owner")) {
              const owners = await deps.orgHooks.countOwners(org.id);
              if (owners <= 1) {
                throw new APIError("BAD_REQUEST", {
                  message: "An organization must keep at least one owner.",
                });
              }
            }
          },
          beforeUpdateMemberRole: async ({ member, newRole, organization: org }) => {
            const current = parseRoles(member.role);
            const next = parseRoles(newRole);
            if (!current.includes("owner") && next.includes("owner")) {
              // Owner transfer requires reauthentication: dedicated audited flow only (§9.3).
              throw new APIError("FORBIDDEN", {
                message: "Ownership can only be granted through the ownership transfer flow.",
              });
            }
            if (current.includes("owner") && !next.includes("owner")) {
              const owners = await deps.orgHooks.countOwners(org.id);
              if (owners <= 1) {
                throw new APIError("BAD_REQUEST", {
                  message: "An organization must keep at least one owner.",
                });
              }
            }
          },
        },
      }),
      twoFactor({ issuer: "kastoo" }),
      ...(deps.withNextCookies === false ? [] : [nextCookies()]), // must remain last (Better Auth docs)
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
