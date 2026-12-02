# ADR-0009 — Email delivery with a capture transport outside deployed environments

**Status**: accepted
**Context**: Spec §9.1 selects Resend with delivery tracking; development and E2E tests must exercise email-verification and invitation links without sending real email or inventing a provider.
**Decision**: `src/integrations/email/sender.ts` sends through Resend when `RESEND_API_KEY` is set. Without a key (only possible in development/test — env validation requires it in staging/production) a _capture_ transport stores the rendered text in `email_deliveries.captured_body` with status `captured`. Every delivery (sent, failed, captured) is recorded. Templates are plain HTML/text builders until React Email rendering lands (AUT-05).
**Consequences**: E2E tests follow real verification links. Captured bodies contain one-time tokens, so the capture transport must never run in deployed environments (enforced by env validation and by `createEmailSender`). Resend itself is not yet verified with a real key.
