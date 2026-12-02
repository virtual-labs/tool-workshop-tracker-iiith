# 0007 — Authentication: NextAuth.js with Google

**Status:** Accepted · 2 Nov 2026 (audit §3)

## Decision
NextAuth.js (Auth.js) with the Google provider. Sessions in httpOnly cookies. A user may sign in only if their email exists in the `users` table; their role comes from that row, not from Google.

## How it works (implemented 30 Nov 2026)
- NextAuth v4.24 (stable; v5 is still beta). JWT sessions, 8 hours.
- Sign-in is refused unless the email exists, un-archived, in `users`. The role is re-read from the database on every request, so removing a user locks them out on their next page load.
- Google OAuth client lives in the Google Cloud project `workshop-tracker-staging` (organisation vlabs.ac.in), audience External, publishing status Testing.
- **PR preview links:** Google only redirects to pre-registered addresses, and every preview has a new one. On previews only, `PREVIEW_LOGIN_PASSWORD` enables a second sign-in form: a *registered* test email plus a shared team passcode. It is never set on staging or production; if it were, anyone with the passcode could sign in as any registered user.
- The sign-in buttons stay disabled until the page's scripts have loaded, and the preview form uses POST, so the passcode can never end up in the address bar or browser history.
- Database errors during sign-in are logged on the server; visitors only see "temporarily unavailable".
- Pages are protected in the `(app)` layout and by `requireUser()`; route handlers must call `currentUser()` themselves. No `proxy.ts` (formerly middleware) is used.

## Consequences
- Staging and production use separate Google OAuth client IDs.
- The audit flags NextAuth as medium maintenance risk because of breaking changes between majors. Pin to the current major, keep it patched, and keep auth calls behind `src/server/auth.ts` so an upgrade touches one module.
