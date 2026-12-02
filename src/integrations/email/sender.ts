import { Resend } from "resend";
import type { AppEnv } from "../../config/env";
import { renderEmail, type TemplateName } from "../../emails/templates";
import type { Locale } from "../../i18n/config";

/**
 * Email delivery (Resend + delivery tracking, §9.1).
 * - With RESEND_API_KEY: sends through Resend and records the provider message id.
 * - Without it (development/test only — env validation requires the key in staging/production):
 *   the "capture" transport stores the rendered message in `email_deliveries.captured_body`
 *   so developers and E2E tests can follow links. Nothing is sent.
 */
export interface DeliveryRecorder {
  record(entry: {
    toAddress: string;
    template: TemplateName;
    locale: Locale;
    subject: string;
    status: "sent" | "failed" | "captured";
    provider: "resend" | "capture";
    providerMessageId?: string | null;
    error?: string | null;
    capturedBody?: string | null;
  }): Promise<void>;
}

export interface SendTemplateInput {
  to: string;
  template: TemplateName;
  locale: Locale;
  url: string;
  vars?: Record<string, string>;
}

export type EmailSender = (input: SendTemplateInput) => Promise<void>;

export function createEmailSender(config: {
  appEnv: AppEnv;
  resendApiKey?: string;
  from?: string;
  recorder: DeliveryRecorder;
}): EmailSender {
  const resend = config.resendApiKey ? new Resend(config.resendApiKey) : null;
  if (!resend && (config.appEnv === "production" || config.appEnv === "staging")) {
    throw new Error("Email provider is required in staging/production");
  }

  return async (input) => {
    const rendered = renderEmail(input.template, input.locale, {
      url: input.url,
      vars: input.vars,
    });
    const base = {
      toAddress: input.to,
      template: input.template,
      locale: input.locale,
      subject: rendered.subject,
    };

    if (!resend) {
      await config.recorder.record({
        ...base,
        status: "captured",
        provider: "capture",
        capturedBody: rendered.text,
      });
      return;
    }
    const { data, error } = await resend.emails.send({
      from: config.from ?? "kastoo <no-reply@localhost>",
      to: input.to,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
    });
    await config.recorder.record({
      ...base,
      status: error ? "failed" : "sent",
      provider: "resend",
      providerMessageId: data?.id ?? null,
      error: error ? error.message : null,
    });
    if (error) throw new Error(`Email delivery failed: ${error.message}`);
  };
}
