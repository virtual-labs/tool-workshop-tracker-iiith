# 0014 — How the team views and analyses data

**Status:** Accepted · 3 Dec 2026

## Context
The team is used to the old tool's Google Sheet, which served for viewing, editing and analysis at once, without validation, history or safe concurrent editing.

## Decision
1. **View and edit in the app.** The Workshops page (filters, sorting, totals, Edit) is the everyday "sheet". Only the app validates, applies roles, records who changed what, and archives rather than deletes.
2. **Analyse in a spreadsheet via download.** "Download as spreadsheet" exports exactly the filtered list as CSV for Google Sheets or Excel. Same role rules as the page. Cells that look like formulas are made safe.
3. **Inspect raw data in Supabase.** The views `workshops_readable` and `users_readable` show names instead of ID numbers in the Table Editor. Editing directly in Supabase bypasses validation and history, and its Delete is permanent, so it's reserved for rare admin corrections.
4. **Not now: a live Google Sheet.** A nightly read-only copy into a Sheet is possible later if the download isn't enough. Two-way sync is ruled out: it would bring back the old tool's problems.

## Consequences
Spreadsheet copies are snapshots; the app stays the single source of truth.
