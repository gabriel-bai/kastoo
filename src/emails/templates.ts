import type { Locale } from "../i18n/config";

/**
 * Transactional email templates (fr/en). Plain, accessible HTML + text.
 * React Email rendering replaces these builders when the full template set lands (AUT-05).
 * Copy register: neutral (vous) — recipients' experience is not always known at auth time.
 */
export type TemplateName = "verify-email" | "reset-password" | "org-invitation";

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

function layout(
  locale: Locale,
  title: string,
  paragraphs: string[],
  cta: { label: string; url: string },
  footer: string,
): RenderedEmail["html"] {
  const body = paragraphs.map((p) => `<p style="margin:0 0 16px">${escapeHtml(p)}</p>`).join("");
  return `<!doctype html><html lang="${locale}"><body style="margin:0;background:#f8f7f3;font-family:Arial,Helvetica,sans-serif;color:#161616">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:520px;background:#ffffff;border:1px solid #e5e5e1;border-radius:8px"><tr><td style="padding:32px">
<p style="margin:0 0 24px;font-weight:700;font-size:20px">kastoo.</p>
<h1 style="margin:0 0 16px;font-size:20px">${escapeHtml(title)}</h1>${body}
<p style="margin:24px 0"><a href="${escapeHtml(cta.url)}" style="display:inline-block;background:#161616;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:6px">${escapeHtml(cta.label)}</a></p>
<p style="margin:0;font-size:12px;color:#5e5e5a">${escapeHtml(footer)}</p>
</td></tr></table></td></tr></table></body></html>`;
}

const copy = {
  fr: {
    "verify-email": {
      subject: "Confirmez votre adresse e-mail",
      title: "Confirmez votre adresse e-mail",
      paragraphs: [
        "Merci de vous être inscrit sur Kastoo. Confirmez votre adresse pour activer votre compte.",
      ],
      cta: "Confirmer mon adresse",
      footer: "Si vous n'êtes pas à l'origine de cette inscription, ignorez cet e-mail.",
    },
    "reset-password": {
      subject: "Réinitialisation de votre mot de passe",
      title: "Réinitialiser votre mot de passe",
      paragraphs: [
        "Une demande de réinitialisation du mot de passe a été faite pour votre compte. Ce lien expire bientôt.",
      ],
      cta: "Choisir un nouveau mot de passe",
      footer:
        "Si vous n'avez rien demandé, ignorez cet e-mail : votre mot de passe reste inchangé.",
    },
    "org-invitation": {
      subject: "Invitation à rejoindre {org} sur Kastoo",
      title: "Vous êtes invité·e à rejoindre {org}",
      paragraphs: [
        "{inviter} vous invite à rejoindre l'espace {org} sur Kastoo avec le rôle « {role} ».",
      ],
      cta: "Voir l'invitation",
      footer:
        "Cette invitation expire automatiquement. Ignorez cet e-mail si vous ne connaissez pas l'expéditeur.",
    },
  },
  en: {
    "verify-email": {
      subject: "Confirm your email address",
      title: "Confirm your email address",
      paragraphs: [
        "Thanks for signing up to Kastoo. Confirm your address to activate your account.",
      ],
      cta: "Confirm my address",
      footer: "If you didn't sign up, you can ignore this email.",
    },
    "reset-password": {
      subject: "Reset your password",
      title: "Reset your password",
      paragraphs: ["A password reset was requested for your account. This link expires soon."],
      cta: "Choose a new password",
      footer: "If you didn't request this, ignore this email: your password stays unchanged.",
    },
    "org-invitation": {
      subject: "Invitation to join {org} on Kastoo",
      title: "You're invited to join {org}",
      paragraphs: ["{inviter} invited you to join the {org} workspace on Kastoo as “{role}”."],
      cta: "View invitation",
      footer:
        "This invitation expires automatically. Ignore this email if you don't know the sender.",
    },
  },
} as const;

const fill = (text: string, vars: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? "");

export function renderEmail(
  template: TemplateName,
  locale: Locale,
  input: { url: string; vars?: Record<string, string> },
): RenderedEmail {
  const c = copy[locale][template];
  const vars = input.vars ?? {};
  const subject = fill(c.subject, vars);
  const title = fill(c.title, vars);
  const paragraphs = c.paragraphs.map((p) => fill(p, vars));
  return {
    subject,
    html: layout(locale, title, paragraphs, { label: c.cta, url: input.url }, c.footer),
    text: [title, "", ...paragraphs, "", `${c.cta}: ${input.url}`, "", c.footer].join("\n"),
  };
}
