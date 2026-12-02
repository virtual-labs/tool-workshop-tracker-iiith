# 0006 — Email: Resend

**Status:** Accepted · 2 Nov 2026 (audit D4)

## Context
The current tool sends via Gmail SMTP with "less secure apps", which Google has deprecated.

## Decision
Send transactional email (user added/removed) through Resend's REST API, wrapped in one `sendEmail()` function so the provider can be swapped (e.g. for Amazon SES on the move to AWS).

## How it works (implemented 2 Dec 2026)
- `src/server/email.ts` calls Resend's REST API with `fetch`; no SDK.
- Emails are sent when an admin adds or removes a user. Sending happens after the database change, and a failed email never undoes it; the admin sees a note to tell the person directly.
- Until `RESEND_API_KEY` and `EMAIL_FROM` are set, emails are skipped and logged. Keep them out of Vercel's Preview environment so test previews never email real people.
- Sending from vlabs.ac.in needs Resend's DNS records added to that domain. Access to the sender's mailbox is not needed.

## Consequences
Requires SPF/DKIM DNS records on the sender domain. Whether `ioc-iiith@vlabs.ac.in` can be used is an open question (audit Q5).
