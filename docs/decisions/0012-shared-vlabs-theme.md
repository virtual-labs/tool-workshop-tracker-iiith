# 0012 — Shared VLabs theme (Palette A: Slate & Saffron)

**Status:** Accepted · 27 Nov 2026 (UI decision U1; theme v2.0)

## Decision
The tool uses the shared `vlabs-theme.css` v2.0 unmodified, plus the rules in `vlabs-theme-reference.md`: navy for structure, saffron for the single primary action, grey for data; section-card pattern for every content block; four-tier buttons; semantic stat-card pastels (mint = Completed, peach = Ongoing, pink = Scheduled).

## How it combines with Tailwind
The theme styles bare elements (`button`, `input`, `table`, `a`). Tailwind's Preflight reset also styles bare elements, and whichever loads last wins. The theme must therefore load **after** Preflight and **before** Tailwind utilities, otherwise every button loses its saffron Tier 1 styling. `src/app/globals.css` does this with `@import "../styles/vlabs-theme.css" layer(base);` after `@import "tailwindcss";` (verified in a browser: bare buttons render `#E8930A`). Theme tokens are also exposed as Tailwind colours (`bg-vl-navy`, `text-vl-muted`, …) so layout code never hard-codes hex values.

The theme file is copied verbatim; tool-specific overrides go in a separate stylesheet so the shared file can be updated by replacing it.

## Layout (resolved 2 Dec 2026)
The UI decisions doc asks to keep the old tool's sidebar; theme v2.0 adds a navy top bar and footer. Both are used:
- **Navy top bar:** tool name, the signed-in user and role, Sign out (Tier 4 utility button).
- **Sidebar** (white, navy text): Workshops, Summary, Templates, then an **Admin** section (Users, Institutes) that only admins see. The current page has a pale saffron background and a saffron left border, using the theme's active-navigation colours.
- **On phones** the sidebar becomes a horizontally scrolling row under the top bar.
- Hiding links is a convenience only. Admin pages check the role in `app/(app)/admin/layout.tsx`, and every server action checks it again.

## Workshops page layout (3 Dec 2026)
- Filters sit in the left sidebar under the navigation (a Next.js parallel route, `app/(app)/@filters`), and fold into a "Filters" disclosure on phones.
- The table uses the full width, with 11 columns: NCID under the centre's name, the four documents in one compact cell, and "recorded by" under the recorded date. No sideways scrolling at common desktop widths.
- Workshop statuses use the theme's semantic pastels: pink = Scheduled, peach = Results due, mint = Completed. The status cards on the Totals panel filter the list.

## Header and table (22 Dec 2026)
- Top bar: Virtual Labs logo (on a white panel, since the logo is made for light backgrounds), "User Guide" and "Help & FAQ" (Tier 4 buttons), the user's display name (email on hover), Sign out.
- Workshops table columns: S. No., Workshop ID, Status, Actions, Workshop date, Nodal centre (admins only), Mode, Labs planned, Usage, Participants, Documents, Recorded. The table scrolls inside its own panel so the column headings stay in view; headings may wrap onto two lines. Fits without sideways scrolling at 1440 px and wider, and at 125% zoom on a 1920 px screen; narrower windows scroll sideways rather than overlapping text.
- Nodal centre and Search sit in the Totals section beside the status cards; the sidebar keeps status, mode, date and number filters.
