import type { ServerEnv } from "../../config/env";
import * as schema from "../../db/schema";
import type { Database } from "../../db/types";
import { dbDeliveryRecorder } from "../../integrations/email/recorder";
import { createEmailSender } from "../../integrations/email/sender";
import { countOwners, onOrganizationCreated } from "../organizations/service";
import { createAuth } from "./config";

/** Wires Better Auth to Kastoo's database, email delivery and organization hooks. */
export function buildAuth(
  db: Database,
  env: ServerEnv,
  options: { withNextCookies?: boolean } = {},
) {
  return createAuth({
    db,
    schema,
    env,
    sendEmail: createEmailSender({
      appEnv: env.APP_ENV,
      resendApiKey: env.RESEND_API_KEY,
      from: env.EMAIL_FROM,
      recorder: dbDeliveryRecorder(db),
    }),
    orgHooks: {
      onOrganizationCreated: (input) => onOrganizationCreated(db, input),
      countOwners: (organizationId) => countOwners(db, organizationId),
    },
    withNextCookies: options.withNextCookies,
  });
}
