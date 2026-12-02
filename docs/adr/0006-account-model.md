# ADR-0006 — Single user, dual experience account model

**Status**: proposed
**Context**: Spec §2 defines two account experiences (talent, company). A person may plausibly be a freelance host and also a member of a brand workspace; agencies representing talents are V2.
**Decision**: One `user` identity. `user_profile.primary_experience` ∈ {talent, company} chosen at sign-up. A talent profile (0..1 per user) and company memberships (0..n) are independent; the UI shows the shell for the current experience and allows switching when both exist. Staff role is a separate attribute.
**Consequences**: No duplicate identities/emails; authorization always evaluates the specific capability (talent profile owner vs org member). If the founder prefers strictly separate accounts, enforce via a check that forbids creating the other side.
