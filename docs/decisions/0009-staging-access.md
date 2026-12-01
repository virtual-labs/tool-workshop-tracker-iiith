# 0009 — Staging and preview access

**Status:** Accepted · 2 Nov 2026 (audit D8)

## Decision
Preview and staging URLs are protected by the app's own Google sign-in: only emails in the staging `users` table can get past the login screen.

## Consequences
Preview deployments must point at the staging database, never production. Seed data in staging must not contain real participant details.
