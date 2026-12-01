# 0001 — Record architecture decisions

**Status:** Accepted · 30 Nov 2026

## Context
Three people will build this tool, and decisions from the Phase 1 audit (D1–D8) and UI review (U1–U4) need to outlive the chat threads they were made in.

## Decision
Every architecture or UI decision that would surprise a new contributor gets an ADR in `docs/decisions/`, merged through a normal PR. The index in `README.md` is updated in the same PR.

## Consequences
Reviewers can point to an ADR instead of re-arguing a choice. Changing a decision means writing a superseding ADR, which keeps the reasoning visible.
