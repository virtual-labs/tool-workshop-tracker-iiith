import "server-only";
import type postgres from "postgres";
import { db } from "./db";
import { parseSearch } from "./search";
import { todayInIndia, type WorkshopInput } from "./workshop-input";
import type { Role } from "./users";

/*
 * Workshops: list (filters, sorting, totals, paging), export, and single-record
 * reads and writes. All filtering and totalling happens in SQL. Column names
 * come from fixed lookup tables below, never from user input.
 *
 * Status is never stored; it is worked out from the record:
 *   completed  results recorded (recorded_date set)
 *   scheduled  planned, date still ahead (in India)
 *   due        planned, date has passed, results not recorded yet
 */

export const STATUSES = ["scheduled", "due", "completed"] as const;
export type Status = (typeof STATUSES)[number];
export const SORTS = ["id", "status", "centre", "workshop", "recorded", "labs", "usage", "participants"] as const;
export type SortKey = (typeof SORTS)[number];
export const NUM_FIELDS = ["labs", "usage", "participants"] as const;
export type NumField = (typeof NUM_FIELDS)[number];
export const DATE_FIELDS = ["workshop", "recorded"] as const;
export type DateField = (typeof DATE_FIELDS)[number];
export const MODES = ["online", "onsite"] as const;
export type Mode = (typeof MODES)[number];

export interface WorkshopFilters {
  status: Status | null;
  dateField: DateField;
  from: string | null; // YYYY-MM-DD
  to: string | null;
  numField: NumField;
  min: number | null;
  max: number | null;
  q: string | null;
  centre: string | null; // institute id; admins only
  mode: Mode | null;
  showArchived: boolean; // admins only
  sort: SortKey;
  dir: "asc" | "desc";
  page: number;
}

export interface Viewer {
  id?: string;
  role: Role;
  instituteId: string | null;
}

export interface WorkshopListRow {
  id: string;
  status: Status;
  ncid: number | null;
  centre: string;
  recordedBy: string; // email
  recordedByName: string; // display name, or email if none
  recordedDate: string | null;
  workshopDate: string;
  labsPlanned: number | null;
  usageRecorded: number | null;
  participants: number | null;
  attendanceLink: string | null;
  photosLink: string | null;
  reportLink: string | null;
  mode: Mode | null; // null: added before modes were tracked
  archived: boolean;
}

export interface WorkshopList {
  rows: WorkshopListRow[];
  /** Completed workshops matching the filters, and their totals. */
  completed: number;
  totalParticipants: number;
  totalUsage: number;
  /** Per-status counts for the same filters, ignoring any status filter (so they can be clicked between). */
  byStatus: Record<Status, number>;
  /** Rows in the table across all pages (includes archived when shown). */
  listed: number;
  page: number;
  pages: number;
}

export const PAGE_SIZE = 50;
export const EXPORT_LIMIT = 20_000;

type Sql = postgres.Sql | postgres.TransactionSql;

function statusExpr(sql: Sql) {
  return sql`(case
    when w.recorded_date is not null then 'completed'
    when w.workshop_date > (now() at time zone 'Asia/Kolkata')::date then 'scheduled'
    else 'due' end)`;
}

/** The WHERE clause for the given filters and viewer. Coordinators are always limited to their own centre. */
function whereClause(sql: Sql, f: WorkshopFilters, viewer: Viewer, opts: { status: boolean; archived: boolean }) {
  const numCol: Record<NumField, postgres.Fragment> = {
    labs: sql`w.labs_planned`,
    usage: sql`w.usage_recorded`,
    participants: sql`w.participants`,
  };
  const dateCol = f.dateField === "recorded" ? sql`w.recorded_date` : sql`w.workshop_date`;
  const like = f.q ? `%${f.q.replace(/[\\%_]/g, (c) => "\\" + c)}%` : null;
  const showArchived = opts.archived && viewer.role === "admin" && f.showArchived;
  return sql`
    where ${showArchived ? sql`true` : sql`w.deleted_at is null`}
    ${viewer.role === "admin" ? sql`` : sql`and w.institute_id = ${viewer.instituteId ?? "-1"}`}
    ${viewer.role === "admin" && f.centre ? sql`and w.institute_id = ${f.centre}` : sql``}
    ${f.mode ? sql`and w.mode = ${f.mode}` : sql``}
    ${opts.status && f.status ? sql`and ${statusExpr(sql)} = ${f.status}` : sql``}
    ${f.from ? sql`and ${dateCol} >= ${f.from}` : sql``}
    ${f.to ? sql`and ${dateCol} <= ${f.to}` : sql``}
    ${f.min !== null ? sql`and ${numCol[f.numField]} >= ${f.min}` : sql``}
    ${f.max !== null ? sql`and ${numCol[f.numField]} <= ${f.max}` : sql``}
    ${f.q ? searchClause(sql, f.q, like as string) : sql``}
  `;
}

/** The search box: workshop ID, NCID, workshop date or month, centre name, or who added it (see search.ts). */
function searchClause(sql: Sql, q: string, like: string) {
  const p = parseSearch(q);
  return sql`and (
    i.name ilike ${like} or u.email ilike ${like} or coalesce(u.name, '') ilike ${like}
    ${p.workshopId !== null ? sql`or w.id = ${p.workshopId}` : sql``}
    ${p.ncid !== null ? sql`or i.ncid = ${p.ncid}` : sql``}
    ${p.dateFrom ? sql`or w.workshop_date between ${p.dateFrom} and ${p.dateTo}` : sql``}
  )`;
}

const FROM = (sql: Sql) => sql`
  from workshops w
  join institutes i on i.id = w.institute_id
  join users u on u.id = w.created_by
`;

function orderBy(sql: Sql, f: WorkshopFilters) {
  const col: Record<SortKey, postgres.Fragment> = {
    id: sql`w.id`,
    status: sql`(case ${statusExpr(sql)} when 'scheduled' then 1 when 'due' then 2 else 3 end)`,
    centre: sql`lower(i.name)`,
    workshop: sql`w.workshop_date`,
    recorded: sql`w.recorded_date`,
    labs: sql`w.labs_planned`,
    usage: sql`w.usage_recorded`,
    participants: sql`w.participants`,
  };
  const dir = f.dir === "asc" ? sql`asc` : sql`desc`;
  return sql`order by (w.deleted_at is not null), ${col[f.sort]} ${dir} nulls last, w.id desc`;
}

type RowRecord = {
  id: string; status: Status; ncid: number | null; centre: string; email: string; recorded_date: string | null;
  workshop_date: string; labs_planned: number | null; usage_recorded: number | null; participants: number | null;
  attendance_link: string | null; photos_link: string | null; report_link: string | null; by_name: string;
  mode: Mode | null; archived: boolean;
};

const ROW_COLUMNS = (sql: Sql) => sql`
  w.id::text, ${statusExpr(sql)} as status, i.ncid, i.name as centre, u.email,
  w.recorded_date::text, w.workshop_date::text, w.labs_planned, w.usage_recorded, w.participants,
  w.attendance_link, w.photos_link, w.report_link, w.mode, coalesce(nullif(u.name, ''), u.email) as by_name,
  (w.deleted_at is not null) as archived
`;

const toRow = (r: RowRecord): WorkshopListRow => ({
  id: r.id, status: r.status, ncid: r.ncid, centre: r.centre, recordedBy: r.email, recordedByName: r.by_name,
  recordedDate: r.recorded_date,
  workshopDate: r.workshop_date, labsPlanned: r.labs_planned, usageRecorded: r.usage_recorded,
  participants: r.participants, attendanceLink: r.attendance_link, photosLink: r.photos_link,
  reportLink: r.report_link, mode: r.mode, archived: r.archived,
});

export async function listWorkshops(f: WorkshopFilters, viewer: Viewer): Promise<WorkshopList> {
  const sql = db();
  if (viewer.role !== "admin" && !viewer.instituteId) {
    return { rows: [], completed: 0, totalParticipants: 0, totalUsage: 0, byStatus: { scheduled: 0, due: 0, completed: 0 }, listed: 0, page: 1, pages: 1 };
  }
  const listWhere = whereClause(sql, f, viewer, { status: true, archived: true });
  const countWhere = whereClause(sql, f, viewer, { status: false, archived: false });
  const pageRows = (page: number) => sql<RowRecord[]>`
    select ${ROW_COLUMNS(sql)} ${FROM(sql)} ${listWhere} ${orderBy(sql, f)}
    limit ${PAGE_SIZE} offset ${(page - 1) * PAGE_SIZE}
  `;

  // Three independent queries, run side by side.
  const requested = Math.max(1, f.page);
  const [[counts], [listed], firstTry] = await Promise.all([
    // Totals: completed workshops only (planned ones have no results yet).
    // Status filter ignored here, so every status card shows its count.
    sql<{ scheduled: number; due: number; completed: number; participants: number; usage: number }[]>`
      select
        count(*) filter (where ${statusExpr(sql)} = 'scheduled')::int as scheduled,
        count(*) filter (where ${statusExpr(sql)} = 'due')::int as due,
        count(*) filter (where ${statusExpr(sql)} = 'completed')::int as completed,
        coalesce(sum(w.participants), 0)::int as participants,
        coalesce(sum(w.usage_recorded), 0)::int as usage
      ${FROM(sql)} ${countWhere}
    `,
    sql<{ n: number }[]>`select count(*)::int as n ${FROM(sql)} ${listWhere}`,
    pageRows(requested),
  ]);
  const pages = Math.max(1, Math.ceil(listed.n / PAGE_SIZE));
  const page = Math.min(requested, pages);
  const rows = page === requested ? firstTry : await pageRows(page);

  return {
    rows: rows.map(toRow),
    completed: counts.completed,
    totalParticipants: counts.participants,
    totalUsage: counts.usage,
    byStatus: { scheduled: counts.scheduled, due: counts.due, completed: counts.completed },
    listed: listed.n,
    page,
    pages,
  };
}

/** Every matching row (up to EXPORT_LIMIT), for "Download as spreadsheet". Same filters and scoping as the list. */
export async function exportWorkshops(f: WorkshopFilters, viewer: Viewer): Promise<WorkshopListRow[]> {
  const sql = db();
  if (viewer.role !== "admin" && !viewer.instituteId) return [];
  const rows = await sql<RowRecord[]>`
    select ${ROW_COLUMNS(sql)} ${FROM(sql)} ${whereClause(sql, f, viewer, { status: true, archived: true })}
    ${orderBy(sql, f)} limit ${EXPORT_LIMIT}
  `;
  return rows.map(toRow);
}

// ── Single workshops: read, add, edit, archive, restore ─────────────

export interface WorkshopRecord {
  id: string;
  status: Status;
  instituteId: string;
  centreName: string;
  recordedBy: string;
  mode: Mode | null;
  workshopDate: string;
  recordedDate: string | null;
  labsPlanned: number | null;
  usageRecorded: number | null;
  participants: number | null;
  reportLink: string | null;
  attendanceLink: string | null;
  photosLink: string | null;
  archived: boolean;
}

export type WorkshopResult = { ok: true; id: string } | { ok: false; error: string };

/** Admins may touch any workshop; coordinators only their own nodal centre's. Applied inside every query. */
function mayTouch(sql: Sql, viewer: Viewer) {
  return viewer.role === "admin" ? sql`` : sql`and w.institute_id = ${viewer.instituteId ?? "-1"}`;
}

export async function getWorkshop(id: string, viewer: Viewer): Promise<WorkshopRecord | null> {
  const sql = db();
  const [r] = await sql<(RowRecord & { institute_id: string })[]>`
    select ${ROW_COLUMNS(sql)}, w.institute_id::text
    ${FROM(sql)}
    where w.id = ${id} ${mayTouch(sql, viewer)}
  `;
  if (!r) return null;
  return {
    id: r.id, status: r.status, instituteId: r.institute_id, centreName: r.centre, recordedBy: r.email,
    mode: r.mode, workshopDate: r.workshop_date, recordedDate: r.recorded_date, labsPlanned: r.labs_planned,
    usageRecorded: r.usage_recorded, participants: r.participants, reportLink: r.report_link,
    attendanceLink: r.attendance_link, photosLink: r.photos_link, archived: r.archived,
  };
}

/** The centre a viewer may record for: coordinators always their own, whatever the form said. */
async function allowedCentre(sql: Sql, viewer: Viewer, requested: string): Promise<string | null> {
  const centre = viewer.role === "admin" ? requested : viewer.instituteId;
  if (!centre) return null;
  const [row] = await sql`select 1 from institutes where id = ${centre} and deleted_at is null`;
  return row ? centre : null;
}

export async function createWorkshop(input: WorkshopInput, viewer: Viewer & { id: string }): Promise<WorkshopResult> {
  const sql = db();
  const centre = await allowedCentre(sql, viewer, input.instituteId);
  if (!centre) return { ok: false, error: "That nodal centre isn’t available." };
  // The recorded date is the day results are submitted: today if they are, none for a plan.
  const recordedDate = input.stage === "completed" ? todayInIndia() : null;
  const [row] = await sql<{ id: string }[]>`
    insert into workshops (institute_id, mode, workshop_date, recorded_date, labs_planned, usage_recorded,
                           participants, report_link, attendance_link, photos_link,
                           created_by, updated_by)
    values (${centre}, ${input.mode}, ${input.workshopDate}, ${recordedDate}, ${input.labsPlanned},
            ${input.usageRecorded}, ${input.participants}, ${input.reportLink}, ${input.attendanceLink},
            ${input.photosLink}, ${viewer.id}, ${viewer.id})
    returning id::text
  `;
  return { ok: true, id: row.id };
}

export async function updateWorkshop(id: string, input: WorkshopInput, viewer: Viewer & { id: string }): Promise<WorkshopResult> {
  return db().begin(async (tx) => {
    const [current] = await tx<{ recorded_date: string | null }[]>`
      select w.recorded_date::text from workshops w
      where w.id = ${id} and w.deleted_at is null ${mayTouch(tx, viewer)}
      for update
    `;
    if (!current) return { ok: false, error: "This workshop doesn’t exist or you can’t edit it." } as const;
    if (current.recorded_date && input.stage === "planned") {
      return { ok: false, error: "This workshop’s results are already recorded, so it can’t go back to being a plan." } as const;
    }
    const centre = await allowedCentre(tx, viewer, input.instituteId);
    if (!centre) return { ok: false, error: "That nodal centre isn’t available." } as const;
    // Keep the original recorded date; set it to today when a plan's results are first recorded.
    const recordedDate = input.stage === "completed" ? (current.recorded_date ?? todayInIndia()) : null;
    await tx`
      update workshops w set
        institute_id = ${centre}, mode = ${input.mode}, workshop_date = ${input.workshopDate},
        recorded_date = ${recordedDate}, labs_planned = ${input.labsPlanned},
        usage_recorded = ${input.usageRecorded}, participants = ${input.participants},
        report_link = ${input.reportLink}, attendance_link = ${input.attendanceLink},
        photos_link = ${input.photosLink},
        updated_by = ${viewer.id}, updated_at = now()
      where w.id = ${id}
    `;
    return { ok: true, id } as const;
  });
}

export async function archiveWorkshop(id: string, viewer: Viewer & { id: string }): Promise<WorkshopResult> {
  const sql = db();
  const rows = await sql`
    update workshops w set deleted_at = now(), deleted_by = ${viewer.id}
    where w.id = ${id} and w.deleted_at is null ${mayTouch(sql, viewer)}
    returning w.id
  `;
  return rows.length ? { ok: true, id } : { ok: false, error: "This workshop doesn’t exist or is already archived." };
}

/** Admins only (checked by the caller). */
export async function restoreWorkshop(id: string): Promise<WorkshopResult> {
  const rows = await db()`
    update workshops set deleted_at = null, deleted_by = null
    where id = ${id} and deleted_at is not null
    returning id
  `;
  return rows.length ? { ok: true, id } : { ok: false, error: "This workshop isn’t archived." };
}
