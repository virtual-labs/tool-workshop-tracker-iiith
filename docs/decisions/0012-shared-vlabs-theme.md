# 0012 — Shared VLabs theme (Palette A: Slate & Saffron)

**Status:** Accepted · 27 Nov 2026 (UI decision U1; theme v2.0)

## Decision
The tool uses the shared `vlabs-theme.css` v2.0 unmodified, plus the rules in `vlabs-theme-reference.md`: navy for structure, saffron for the single primary action, grey for data; section-card pattern for every content block; four-tier buttons; semantic stat-card pastels (mint = Completed, peach = Ongoing, pink = Scheduled).

## How it combines with Tailwind
The theme styles bare elements (`button`, `input`, `table`, `a`). Tailwind's Preflight reset also styles bare elements, and whichever loads last wins. The theme must therefore load **after** Preflight and **before** Tailwind utilities, otherwise every button loses its saffron Tier 1 styling. `src/app/globals.css` does this with `@import "../styles/vlabs-theme.css" layer(base);` after `@import "tailwindcss";` (verified in a browser: bare buttons render `#E8930A`). Theme tokens are also exposed as Tailwind colours (`bg-vl-navy`, `text-vl-muted`, …) so layout code never hard-codes hex values.

The theme file is copied verbatim; tool-specific overrides go in a separate stylesheet so the shared file can be updated by replacing it.

## Open question
The UI decisions doc says to preserve the existing **sidebar** navigation, while theme v2.0 formalises a navy **top nav** and footer. These can coexist (top nav for brand and Help/Sign out, sidebar for sections), but the layout should be confirmed before the Phase 2 list page is built.
