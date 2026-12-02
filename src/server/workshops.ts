import "server-only";
import type postgres from "postgres";
import { db } from "./db";
import { todayInIndia, type WorkshopInput } from "./workshop-input";
import type { Role } from "./users";

/*
 * Workshop list: filters, sorting, totals and paging, all done in SQL.
 * Column names come from fixed lookup tables below, never from user input.
 */

export const SORTS = ["id", "ncid", "centre", "email", "recorded", "workshop", "labs", "usage", "participants"] as const;
export type SortKey = (typeof SORTS)[number];
export const NUM_FIELDS = ["labs", "usage", "participants"] as const;
export type NumField = (typeof NUM_FIELDS)[number];
export const DATE_FIELDS = ["workshop", "recorded"] as const;
export const MODES = ["online", "onsite"] as const;
export type Mode = (typeof MODES)[number];
export type DateField = (typeof DATE_FIELDS)[number];

export interface WorkshopFilters {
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
  ncid: number | null;
  centre: string;
  recordedBy: string;
  recordedDate: string;
  workshopDate: string;
  labsPlanned: number;
  usageRecorded: number;
  participants: number;
  reportLink: string | null;
  attendanceLink: string | null;
  photosLink: string | null;
  letterLink: string | null;
  mode: Mode | null; // null: recorded before modes were tracked
  archived: boolean;
}

export interface WorkshopList {
  rows: WorkshopListRow[];
  total: number; // active workshops matching the filters
  listed: number; // rows in the table (includes archived when shown)
  totalParticipants: number;
  totalUsage: number;
  page: number;
  pages: number;
}

export const PAGE_SIZE = 50;

export async function listWorkshops(f: WorkshopFilters, viewer: Viewer): Promise<WorkshopList> {
  const sql = db();

  const sortCol: Record<SortKey, postgres.Fragment> = {
    id: sql`w.id`,
    ncid: sql`i.ncid`,
    centre: sql`lower(i.name)`,
    email: sql`u.email`,
    recorded: sql`w.recorded_date`,
    workshop: sql`w.workshop_date`,
    labs: sql`w.labs_planned`,
    usage: sql`w.usage_recorded`,
    participants: sql`w.participants`,
  };
  const numCol: Record<NumField, postgres.Fragment> = {
    labs: sql`w.labs_planned`,
    usage: sql`w.usage_recorded`,
    participants: sql`w.participants`,
  };
  const dateCol = f.dateField === "recorded" ? sql`w.recorded_date` : sql`w.workshop_date`;

  // Coordinators only ever see their own nodal centre's workshops.
  if (viewer.role !== "admin" && !viewer.instituteId) {
    return { rows: [], total: 0, listed: 0, totalParticipants: 0, totalUsage: 0, page: 1, pages: 1 };
  }
  const scope = viewer.role === "admin" ? sql`` : sql`and w.institute_id = ${viewer.instituteId}`;
  const centre = viewer.role === "admin" && f.centre ? sql`and w.institute_id = ${f.centre}` : sql``;
  const mode = f.mode ? sql`and w.mode = ${f.mode}` : sql``;
  const from = f.from ? sql`and ${dateCol} >= ${f.from}` : sql``;
  const to = f.to ? sql`and ${dateCol} <= ${f.to}` : sql``;
  const min = f.min !== null ? sql`and ${numCol[f.numField]} >= ${f.min}` : sql``;
  const max = f.max !== null ? sql`and ${numCol[f.numField]} <= ${f.max}` : sql``;
  const like = f.q ? `%${f.q.replace(/[\\%_]/g, (c) => "\\" + c)}%` : null;
  const search = f.q
    ? sql`and (i.name ilike ${like} or u.email ilike ${like} or i.ncid::text = ${f.q.trim()})`
    : sql``;

  const filters = sql`${scope} ${centre} ${mode} ${from} ${to} ${min} ${max} ${search}`;
  // Archived rows can be listed (admins), but never count towards the totals.
  const showArchived = viewer.role === "admin" && f.showArchived;
  const where = showArchived ? sql`where true ${filters}` : sql`where w.deleted_at is null ${filters}`;
  const base = sql`
    from workshops w
    join institutes i on i.id = w.institute_id
    join users u on u.id = w.created_by
  `;

  const direction = f.dir === "asc" ? sql`asc` : sql`desc`;
  const pageRows = (page: number) => sql<
    {
      id: string; ncid: number | null; centre: string; email: string; recorded_date: string;
      workshop_date: string; labs_planned: number; usage_recorded: number; participants: number;
      report_link: string | null; attendance_link: string | null; photos_link: string | null;
      letter_link: string | null; mode: Mode | null; archived: boolean;
    }[]
  >`
    select w.id::text, i.ncid, i.name as centre, u.email,
           w.recorded_date::text, w.workshop_date::text,
           w.labs_planned, w.usage_recorded, w.participants,
           w.report_link, w.attendance_link, w.photos_link, w.letter_link, w.mode,
           (w.deleted_at is not null) as archived
    ${base} ${where}
    order by (w.deleted_at is not null), ${sortCol[f.sort]} ${direction} nulls last, w.id desc
    limit ${PAGE_SIZE} offset ${(page - 1) * PAGE_SIZE}
  `;

  // Totals and the requested page run side by side (one round trip, not two).
  const requested = Math.max(1, f.page);
  const [[totals], firstTry] = await Promise.all([
    sql<{ n: number; participants: number; usage: number; listed: number }[]>`
      select count(*) filter (where w.deleted_at is null)::int as n,
             coalesce(sum(w.participants) filter (where w.deleted_at is null), 0)::int as participants,
             coalesce(sum(w.usage_recorded) filter (where w.deleted_at is null), 0)::int as usage,
             count(*)::int as listed
      ${base} ${where}
    `,
    pageRows(requested),
  ]);
  const pages = Math.max(1, Math.ceil(totals.listed / PAGE_SIZE));
  const page = Math.min(requested, pages);
  // Only if the address asked for a page past the end: fetch the last page instead.
  const rows = page === requested ? firstTry : await pageRows(page);

  return {
    rows: rows.map((r) => ({
      id: r.id,
      ncid: r.ncid,
      centre: r.centre,
      recordedBy: r.email,
      recordedDate: r.recorded_date,
      workshopDate: r.workshop_date,
      labsPlanned: r.labs_planned,
      usageRecorded: r.usage_recorded,
      participants: r.participants,
      reportLink: r.report_link,
      attendanceLink: r.attendance_link,
      photosLink: r.photos_link,
      letterLink: r.letter_link,
      mode: r.mode,
      archived: r.archived,
    })),
    total: totals.n,
    listed: totals.listed,
    totalParticipants: totals.participants,
    totalUsage: totals.usage,
    page,
    pages,
  };
}

// ── Single workshops: read, add, edit, archive, restore ─────────────

export interface WorkshopRecord extends Omit<WorkshopInput, "mode"> {
  id: string;
  mode: Mode | null; // null for records from before modes were tracked
  recordedDate: string;
  centreName: string;
  recordedBy: string;
  archived: boolean;
}

export type WorkshopResult = { ok: true; id: string } | { ok: false; error: string };

/**
 * Who may touch which workshop: admins any; coordinators only their own
 * nodal centre's. Applied inside every query below, not just in the UI.
 */
function mayTouch(sql: postgres.Sql | postgres.TransactionSql, viewer: Viewer) {
  return viewer.role === "admin" ? sql`` : sql`and w.institute_id = ${viewer.instituteId ?? "-1"}`;
}

export async function getWorkshop(id: string, viewer: Viewer): Promise<WorkshopRecord | null> {
  const sql = db();
  const [r] = await sql<
    {
      id: string; institute_id: string; centre: string; email: string; workshop_date: string; recorded_date: string;
      labs_planned: number; usage_recorded: number; participants: number; report_link: string | null;
      attendance_link: string | null; photos_link: string | null; letter_link: string | null;
      mode: Mode | null; archived: boolean;
    }[]
  >`
    select w.id::text, w.institute_id::text, i.name as centre, u.email,
           w.workshop_date::text, w.recorded_date::text, w.labs_planned, w.usage_recorded, w.participants,
           w.report_link, w.attendance_link, w.photos_link, w.letter_link, w.mode,
           (w.deleted_at is not null) as archived
    from workshops w
    join institutes i on i.id = w.institute_id
    join users u on u.id = w.created_by
    where w.id = ${id} ${mayTouch(sql, viewer)}
  `;
  if (!r) return null;
  return {
    id: r.id, instituteId: r.institute_id, centreName: r.centre, recordedBy: r.email,
    workshopDate: r.workshop_date, recordedDate: r.recorded_date, labsPlanned: r.labs_planned,
    usageRecorded: r.usage_recorded, participants: r.participants, reportLink: r.report_link,
    attendanceLink: r.attendance_link, photosLink: r.photos_link, letterLink: r.letter_link,
    mode: r.mode, archived: r.archived,
  };
}

/** The centre a viewer may record for: coordinators always their own, whatever the form said. */
async function allowedCentre(
  sql: postgres.Sql | postgres.TransactionSql,
  viewer: Viewer,
  requested: string,
): Promise<string | null> {
  const centre = viewer.role === "admin" ? requested : viewer.instituteId;
  if (!centre) return null;
  const [row] = await sql`select 1 from institutes where id = ${centre} and deleted_at is null`;
  return row ? centre : null;
}

export async function createWorkshop(input: WorkshopInput, viewer: Viewer & { id: string }): Promise<WorkshopResult> {
  const sql = db();
  const centre = await allowedCentre(sql, viewer, input.instituteId);
  if (!centre) return { ok: false, error: "That nodal centre isn’t available." };
  const [row] = await sql<{ id: string }[]>`
    insert into workshops (institute_id, mode, workshop_date, recorded_date, labs_planned, usage_recorded,
                           participants, report_link, attendance_link, photos_link, letter_link,
                           created_by, updated_by)
    values (${centre}, ${input.mode}, ${input.workshopDate}, ${todayInIndia()}, ${input.labsPlanned},
            ${input.usageRecorded}, ${input.participants}, ${input.reportLink}, ${input.attendanceLink},
            ${input.photosLink}, ${input.letterLink}, ${viewer.id}, ${viewer.id})
    returning id::text
  `;
  return { ok: true, id: row.id };
}

export async function updateWorkshop(
  id: string,
  input: WorkshopInput,
  viewer: Viewer & { id: string },
): Promise<WorkshopResult> {
  const sql = db();
  const centre = await allowedCentre(sql, viewer, input.instituteId);
  if (!centre) return { ok: false, error: "That nodal centre isn’t available." };
  const rows = await sql`
    update workshops w set
      institute_id = ${centre}, mode = ${input.mode}, workshop_date = ${input.workshopDate},
      labs_planned = ${input.labsPlanned}, usage_recorded = ${input.usageRecorded},
      participants = ${input.participants}, report_link = ${input.reportLink},
      attendance_link = ${input.attendanceLink}, photos_link = ${input.photosLink},
      letter_link = ${input.letterLink},
      updated_by = ${viewer.id}, updated_at = now()
    where w.id = ${id} and w.deleted_at is null ${mayTouch(sql, viewer)}
    returning w.id
  `;
  return rows.length ? { ok: true, id } : { ok: false, error: "This workshop doesn’t exist or you can’t edit it." };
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
