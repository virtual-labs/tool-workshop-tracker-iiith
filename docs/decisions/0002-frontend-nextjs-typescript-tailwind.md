# 0002 — Frontend: Next.js 16 + TypeScript + Tailwind v4

**Status:** Accepted · 30 Nov 2026

## Context
The current tool uses Create React App, which the audit rejected because it is unmaintained. The audit recommended "Next.js 14+". On 30 Nov 2026 the npm registry showed Next.js 14's last release on 11 Dec 2025, while 15.5.x and 16.x were still being patched, so starting on 14 would repeat the CRA problem.

## Decision
- Next.js 16 (16.4.6 at scaffold time), App Router, React 19
- TypeScript, strict mode
- Tailwind CSS v4
- Node.js 22 (`.nvmrc`)
- ESLint 9, as shipped by Next.js. ESLint 10 works, but Next's lint plugins don't yet declare support for it; move when they do.

## Consequences
- Older tutorials don't match: `middleware.ts` is now `proxy.ts`, lint runs via `eslint` (not `next lint`), and request APIs such as `cookies()` are async.
- NextAuth v4.24.x officially supports Next 16, so auth is unaffected (ADR 0007).
- Patch releases are applied through Dependabot-style PRs; major upgrades get their own PR and a note here.
