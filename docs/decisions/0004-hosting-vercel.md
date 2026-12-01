# 0004 — Vercel for previews and staging; AWS for production

**Status:** Accepted · 2 Nov 2026 (audit D2) · amended 30 Nov 2026

## Context
Preview URLs per PR suit a three-person review workflow. The current tool splits secrets between AWS Parameter Store and GCP.

## Decision
- Vercel (Hobby plan) hosts PR preview deployments and staging only. Production will run on AWS ECS (ADR 0011).
- Staging and preview secrets are Vercel environment variables. Production secrets will live in AWS (Secrets Manager or SSM). `.env.example` lists every key, with no values.

## Consequences
- Only the repo owner can see Vercel deployments and logs on Hobby. Accepted: teammates review through the preview URLs.
- Hobby is for non-commercial use; a test-only deployment of a non-profit, government-funded tool fits that.
