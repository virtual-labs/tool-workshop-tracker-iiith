# 0006 — Email: Resend

**Status:** Accepted · 2 Nov 2026 (audit D4)

## Context
The current tool sends via Gmail SMTP with "less secure apps", which Google has deprecated.

## Decision
Send transactional email (user added/removed) through Resend's REST API, wrapped in one `sendEmail()` function so the provider can be swapped (e.g. for Amazon SES on the move to AWS).

## Consequences
Requires SPF/DKIM DNS records on the sender domain. Whether `ioc-iiith@vlabs.ac.in` can be used is an open question (audit Q5).
