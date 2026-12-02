# Environment variables: where each one lives

Vercel has three environments. For this project, Vercel's **Production** is our **staging** (production proper will run on AWS).

| Variable | Vercel Production (= staging) | Vercel Preview (PR links) | Local `.env.local` |
| --- | --- | --- | --- |
| `DATABASE_URL` | ✓ transaction pooler | ✓ same staging DB | ✓ |
| `MIGRATE_DATABASE_URL` | — | — | ✓ session pooler, only to run migrations |
| `NEXTAUTH_URL` | `https://tool-workshop-tracker-iiith.vercel.app` | **leave unset** | `http://localhost:3000` |
| `NEXTAUTH_SECRET` | ✓ | ✓ (same value is fine) | ✓ (any value) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | ✓ | — (Google can't redirect to preview links) | ✓ |
| `PREVIEW_LOGIN_PASSWORD` | **never** | ✓ shared team passcode | optional |
| `RESEND_API_KEY` / `EMAIL_FROM` | ✓ once the vlabs.ac.in domain is verified in Resend | — (so previews don't email real people) | optional |

Rules:
- Previews always use the **staging** database, never production (ADR 0009).
- After changing a variable in Vercel, redeploy for it to take effect: Deployments → latest → ⋯ → Redeploy.
- Secrets are never pasted into chats, issues, PRs or commits.
