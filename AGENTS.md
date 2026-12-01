<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project rules (Workshop Tracker)

- Read `docs/decisions/` before changing architecture. A new decision needs a new ADR.
- No `@vercel/*` packages, Vercel Cron or edge runtime (ADR 0011). Production runs on AWS ECS.
- UI follows the shared VLabs theme (ADR 0012): `.section` / `.section-head` / `.section-body` for every content block, one saffron (Tier 1) button per screen, table-row buttons are Tier 3, never colour plain numbers saffron. Use `vl-*` Tailwind colours, never raw hex.
- Never edit `src/styles/vlabs-theme.css`; it is shared across VLabs tools. Overrides go in `src/app/globals.css`.
- Every route handler checks the session and role before touching data.
