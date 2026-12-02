# AI specification

Derived from master §7. AI is embedded discreetly, never the primary interface, and every optional
feature can be disabled with manual workflows still complete.

## Principles (hard rules)

- No autonomous hiring/rejection, message sending, contract acceptance, payment authorization, or financial calculation by an LLM.
- Matching: hard eligibility filters → deterministic scoring → embeddings → LLM interpretation/explanation. Explain factors and uncertainty; a score is **not** a success probability.
- Cold start: talents without history must not be systematically penalized (score uses skills/fit, history as bonus with uncertainty, exploration slots).
- Exclude protected characteristics, biometric/emotion analysis and inappropriate proxies (e.g. photo, age, name-derived signals).
- Coaching is private and based on transcript/content only.
- No fabricated credentials, statistics, reviews or product claims; the user validates generated commercial content before use.
- EU AI Act + GDPR assessment before enabling employment/access-to-work ranking (OD-18). Human review alone ≠ compliance.

## Capabilities (matrix AI-01…AI-14)

Matching + explanations; semantic search both sides; mission generation from text/URL/docs; briefs and
scripts (selling points, FAQ, objections, CTA); profile guidance; application drafting; contextual rate
recommendations; video/replay transcription, product identification, coaching; translation;
conversation/campaign summaries; performance analysis, anomalies, next-session suggestions, narrative
reports; training recommendations; contextual page assistant; support assistant with human handoff.

## Architecture

- `src/integrations/ai`: provider interface over Vercel AI SDK; task-specific routing; one provider is enough at launch.
- Structured output validated with Zod; invalid output → retry/repair or explicit failure state.
- Versioned prompts (`prompt_versions`), recorded per generation.
- Embeddings in pgvector (`embeddings` with source type/id/version, model, dimension); hybrid with PostgreSQL full-text.
- **Authorization-scoped retrieval before ranking**: candidate sets are filtered by visibility/permissions in SQL first.
- Async jobs (Trigger.dev) for transcription and replay analysis.
- `ai_usage` accounting (tokens, cost, user/org), quotas per plan, feature flags per capability.

## Security

Treat websites/files as untrusted: SSRF protection on URL fetch (scheme allowlist, DNS resolution + private range block, size/time limits, no redirects to private ranges); strip secrets and sensitive fields from context; tool calls restricted to read-only, scoped functions; prompt-injection test set; outputs validated before display; minimal logs with retention/redaction.

## Evaluation

Curated test sets for relevance, fairness (cold start, demographic-proxy-free), factuality, injection resistance, latency and cost. Score weights are **not approved** — calibrate on pilot data (OD-18).
