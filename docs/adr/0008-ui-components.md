# ADR-0008 — UI components authored in the shadcn pattern on radix-ui

**Status**: accepted
**Context**: Spec §8 selects shadcn/ui heavily customized. The shadcn registry is unreachable from the build environment, and shadcn components are copied source anyway.
**Decision**: Author components in `src/components/ui` following shadcn conventions (radix-ui primitives, `class-variance-authority`, `cn()` with tailwind-merge, semantic tokens). They can be diffed against upstream later.
**Consequences**: No build-time dependency on the registry; components consume only semantic tokens, keeping Phase-8 restyling a token change.
