# 0008 — Fixed schema instead of dynamic columns

**Status:** Accepted · 2 Nov 2026 (audit D7)

## Context
Today, field types are inferred from Sheet column-header keywords, which is fragile and unvalidated.

## Decision
Workshops have a fixed set of typed columns with database constraints. Variation between workshop types is handled by the template system.

## Fields (agreed 3 Dec 2026, from the old tool's sheets)
| Old column | New field | Notes |
| --- | --- | --- |
| S. No | `workshops.id` | |
| NCID, Nodal Center | `institute_id` → `institutes.ncid`, `institutes.name` | NCID lives on the nodal centre, not repeated per workshop |
| Email | `created_by` → `users.email` | Filled in from whoever is signed in |
| Recorded Date | `recorded_date` | The date the data was submitted to the tracker: set automatically when a workshop is added, never typed, unchanged by edits |
| Workshop Date | `workshop_date` | Single date, as before |
| No. Of Labs Planned | `labs_planned` | Whole number ≥ 0 |
| Usage Recorded | `usage_recorded` | Whole number ≥ 0. One usage = loading both the content and the simulation of a single experiment |
| Participants | `participants` | Whole number ≥ 0 |
| Report / Attendance / Event Photographs Drive links | `report_link`, `attendance_link`, `photos_link` | Optional, must start with http(s)://. For online workshops "photographs" holds the participants' screenshot |
| (new) Mode | `mode` (migration 0004) | `online` or `onsite`; required when adding or editing. Empty for records from before it existed |
| (new) Letter from the head of the college | `letter_link` (migration 0004) | Optional Drive link; required by the Virtual Labs process for both modes |
| Templates sheet: Name, Link | `templates.name`, `templates.link` | Documents nodal centres fill in and upload. Admins and coordinators add; only admins archive |
| Feedback Links sheet: Nodal Center, Feedback Link | `institutes.feedback_link` (migration 0003) | One Google Form per nodal centre; admins set it, coordinators see their own |

Not carried over from the first draft: end date, disciplines, and status badges. (Mode was added back in migration 0004, once the workshop process document showed the two modes need different documents.) The old tool didn't use them; add them later by migration if needed.

Coordinators see, add, edit and archive only their own nodal centre's workshops; this is enforced in the database queries, not just the UI. Only admins can restore archived workshops.

## Planned workshops (migration 0005, 3 Dec 2026)
A workshop can be planned before it happens. Status is derived, never stored:
- **Scheduled**: no results yet, date still ahead (in India)
- **Results due**: no results yet, date has passed
- **Completed**: results recorded

The database enforces that results are all-or-nothing: recorded date, usage and participants are either all filled in or all empty. Totals (participants, usage) count completed workshops only. A completed workshop can't be turned back into a plan. Labs planned is optional for a plan and required once results are recorded (migration 0006). Plans can be up to two years ahead; results only for dates that have passed. Cancelled plans are archived.

## Documents when recording results (4 Dec 2026)
Coordinators must link all four documents (attendance, photographs or screenshot, head-of-college letter, report) to record results; until then the workshop stays Results due. Admins may save without them, for correcting old records that never had every document. This is checked by the server action, not the database, so imported historical records with gaps remain valid.

## Changes of 22 Dec 2026
- **Workshop ID** shown as `Workshop-P191` while planned and `Workshop-191` once results are recorded; the number (`workshops.id`) never changes. A separate **S. No.** column numbers the rows as listed.
- **One report document:** the head-of-college letter is the workshop report. Migration 0007 copied letter links into `report_link` wherever the report was empty; where both existed, the old letter link stays in `letter_link` (no longer shown in the app, visible as "Earlier letter link" in `workshops_readable`). Coordinators need three documents to record results: Workshop Attendance Sheet, photographs or screenshot, Workshop Report.
- **Search** (`src/server/search.ts`) understands workshop IDs in any form, NCIDs, a day (`20-11-2026`, `20 Nov 2026`) or a month (`11-2026`, `Nov 2026`), nodal centre names, and the name or email of whoever added the workshop.
- Default order stays furthest-ahead workshop date first.

## Validation rules (`src/server/workshop-input.ts`)
- Workshop date: a real date, not before 2009, not in the future (judged in Indian time). Recorded date is automatic, so it needs no checks.
- Labs planned, usage recorded, participants: whole numbers from 0, with sanity ceilings (500, 1 crore, 1 lakh).
- Drive links: optional; if given, a full `http(s)://` address (blocks `javascript:` and similar).
- The browser enforces the same limits first; the server always re-checks.
- Not enforced in the database itself (only in the app), so that old records being imported in Phase 4 that break a rule can be reviewed instead of blocking the whole import.
- Filters: a "From" date after "To", or "At least" above "At most", is stopped in the browser and explained on the page if it arrives anyway.

## Consequences
Adding a field is a migration plus a form change, reviewed like any other PR. A full export of current Sheet column names is needed before the schema is finalised (audit Q6).
