# 0008 — Fixed schema instead of dynamic columns

**Status:** Accepted · 2 Nov 2026 (audit D7)

## Context
Today, field types are inferred from Sheet column-header keywords, which is fragile and unvalidated.

## Decision
Workshops have a fixed set of typed columns with database constraints. Variation between workshop types is handled by the template system.

## Consequences
Adding a field is a migration plus a form change, reviewed like any other PR. A full export of current Sheet column names is needed before the schema is finalised (audit Q6).
