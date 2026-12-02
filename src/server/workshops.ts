import "server-only";
import type postgres from "postgres";
import { db } from "./db";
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
  sort: SortKey;
  dir: "asc" | "desc";
  page: number;
}

export interface Viewer {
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
}

export interface WorkshopList {
  rows: WorkshopListRow[];
  total: number;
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
    return { rows: [], total: 0, totalParticipants: 0, totalUsage: 0, page: 1, pages: 1 };
  }
  const scope = viewer.role === "admin" ? sql`` : sql`and w.institute_id = ${viewer.instituteId}`;
  const centre = viewer.role === "admin" && f.centre ? sql`and w.institute_id = ${f.centre}` : sql``;
  const from = f.from ? sql`and ${dateCol} >= ${f.from}` : sql``;
  const to = f.to ? sql`and ${dateCol} <= ${f.to}` : sql``;
  const min = f.min !== null ? sql`and ${numCol[f.numField]} >= ${f.min}` : sql``;
  const max = f.max !== null ? sql`and ${numCol[f.numField]} <= ${f.max}` : sql``;
  const like = f.q ? `%${f.q.replace(/[\\%_]/g, (c) => "\\" + c)}%` : null;
  const search = f.q
    ? sql`and (i.name ilike ${like} or u.email ilike ${like} or i.ncid::text = ${f.q.trim()})`
    : sql``;

  const where = sql`
    where w.deleted_at is null ${scope} ${centre} ${from} ${to} ${min} ${max} ${search}
  `;
  const base = sql`
    from workshops w
    join institutes i on i.id = w.institute_id
    join users u on u.id = w.created_by
  `;

  const [totals] = await sql<{ n: number; participants: number; usage: number }[]>`
    select count(*)::int as n,
           coalesce(sum(w.participants), 0)::int as participants,
           coalesce(sum(w.usage_recorded), 0)::int as usage
    ${base} ${where}
  `;
  const pages = Math.max(1, Math.ceil(totals.n / PAGE_SIZE));
  const page = Math.min(Math.max(1, f.page), pages);
  const direction = f.dir === "asc" ? sql`asc` : sql`desc`;

  const rows = await sql<
    {
      id: string; ncid: number | null; centre: string; email: string; recorded_date: string;
      workshop_date: string; labs_planned: number; usage_recorded: number; participants: number;
      report_link: string | null; attendance_link: string | null; photos_link: string | null;
    }[]
  >`
    select w.id::text, i.ncid, i.name as centre, u.email,
           w.recorded_date::text, w.workshop_date::text,
           w.labs_planned, w.usage_recorded, w.participants,
           w.report_link, w.attendance_link, w.photos_link
    ${base} ${where}
    order by ${sortCol[f.sort]} ${direction} nulls last, w.id desc
    limit ${PAGE_SIZE} offset ${(page - 1) * PAGE_SIZE}
  `;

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
    })),
    total: totals.n,
    totalParticipants: totals.participants,
    totalUsage: totals.usage,
    page,
    pages,
  };
}
