## What this changes

<!-- One or two sentences. Link the issue: "Closes #12" -->

Closes #

## How to check it

<!-- Steps a reviewer can follow on the Vercel preview URL. -->

1.

## Checklist

- [ ] CI passes (lint, type-check, build)
- [ ] Tried on the preview deployment as **admin** and as **nodal coordinator** (if the change touches either)
- [ ] Uses the shared theme: section-card pattern, four-tier buttons, at most one saffron button per screen
- [ ] No `@vercel/*` packages or Vercel-only features (see ADR 0011)
- [ ] No secrets, `.env` files or credentials in the diff
- [ ] New architecture or UI decision? Added an ADR under `docs/decisions/`
