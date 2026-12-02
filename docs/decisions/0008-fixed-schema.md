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
| Recorded Date | `recorded_date` | |
| Workshop Date | `workshop_date` | Single date, as before |
| No. Of Labs Planned | `labs_planned` | Whole number ≥ 0 |
| Usage Recorded | `usage_recorded` | Whole number ≥ 0 |
| Participants | `participants` | Whole number ≥ 0 |
| Report / Attendance / Event Photographs Drive links | `report_link`, `attendance_link`, `photos_link` | Optional, must start with http(s):// |
| Templates sheet: Name, Link | `templates.name`, `templates.link` | Documents nodal centres fill in and upload |

Not carried over from the first draft: end date, mode, disciplines, and status badges. The old tool didn't use them; add them later by migration if needed.

Coordinators see and filter only their own nodal centre's workshops; this is enforced in the database query, not just the UI.

## Consequences
Adding a field is a migration plus a form change, reviewed like any other PR. A full export of current Sheet column names is needed before the schema is finalised (audit Q6).
