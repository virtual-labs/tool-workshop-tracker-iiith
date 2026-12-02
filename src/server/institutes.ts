import "server-only";
import { db } from "./db";

/*
 * "Institutes" in code = "Nodal centres" in the UI. Each has an official NCID
 * (nodal centre ID) that appears on every workshop record.
 */

export interface InstituteRow {
  id: string;
  name: string;
  ncid: number | null;
  activeUsers: number;
  createdAt: Date;
  archivedAt: Date | null;
}

export async function listInstitutes(includeArchived: boolean): Promise<InstituteRow[]> {
  const rows = await db()<
    { id: string; name: string; ncid: number | null; active_users: number; created_at: Date; deleted_at: Date | null }[]
  >`
    select i.id::text, i.name, i.ncid, i.created_at, i.deleted_at,
           count(u.id) filter (where u.deleted_at is null)::int as active_users
    from institutes i
    left join users u on u.institute_id = i.id
    where ${includeArchived} or i.deleted_at is null
    group by i.id
    order by (i.deleted_at is not null), lower(i.name)
  `;
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    ncid: r.ncid,
    activeUsers: r.active_users,
    createdAt: r.created_at,
    archivedAt: r.deleted_at,
  }));
}

export type InstituteResult = { ok: true } | { ok: false; error: string };

function duplicateMessage(e: unknown, name: string, ncid: number): string | null {
  if (typeof e !== "object" || e === null || (e as { code?: string }).code !== "23505") return null;
  const constraint = (e as { constraint_name?: string }).constraint_name ?? "";
  return constraint.includes("ncid")
    ? `NCID ${ncid} already belongs to another nodal centre.`
    : `“${name}” already exists.`;
}

export async function createInstitute(name: string, ncid: number): Promise<InstituteResult> {
  try {
    await db()`insert into institutes (name, ncid) values (${name}, ${ncid})`;
    return { ok: true };
  } catch (e) {
    const msg = duplicateMessage(e, name, ncid);
    if (msg) return { ok: false, error: msg };
    throw e;
  }
}

export async function updateInstitute(id: string, name: string, ncid: number): Promise<InstituteResult> {
  try {
    const rows = await db()`
      update institutes set name = ${name}, ncid = ${ncid}
      where id = ${id} and deleted_at is null
      returning id
    `;
    return rows.length ? { ok: true } : { ok: false, error: "That nodal centre no longer exists." };
  } catch (e) {
    const msg = duplicateMessage(e, name, ncid);
    if (msg) return { ok: false, error: msg };
    throw e;
  }
}

/** Archive (soft-delete). Refused while active users or workshops still belong to it. */
export async function archiveInstitute(id: string): Promise<InstituteResult> {
  const [row] = await db()<{ active_users: number; active_workshops: number }[]>`
    select
      (select count(*) from users where institute_id = ${id} and deleted_at is null)::int as active_users,
      (select count(*) from workshops where institute_id = ${id} and deleted_at is null)::int as active_workshops
  `;
  if (row.active_users > 0) {
    const n = row.active_users;
    return {
      ok: false,
      error: `This nodal centre still has ${n} active user${n === 1 ? "" : "s"}. Move or remove them first.`,
    };
  }
  if (row.active_workshops > 0) {
    const n = row.active_workshops;
    return {
      ok: false,
      error: `This nodal centre has ${n} workshop record${n === 1 ? "" : "s"}, so it can’t be archived.`,
    };
  }
  await db()`update institutes set deleted_at = now() where id = ${id} and deleted_at is null`;
  return { ok: true };
}

export async function restoreInstitute(id: string): Promise<InstituteResult> {
  try {
    await db()`update institutes set deleted_at = null where id = ${id}`;
    return { ok: true };
  } catch (e) {
    if (typeof e === "object" && e !== null && (e as { code?: string }).code === "23505") {
      return { ok: false, error: "An active nodal centre with the same name or NCID already exists." };
    }
    throw e;
  }
}

// ── Feedback form links (one per nodal centre) ─────────────────────

export interface FeedbackRow {
  id: string;
  name: string;
  ncid: number | null;
  link: string | null;
}

/** Admins: every active centre (optionally searched). Coordinators: only their own. */
export async function listFeedbackLinks(
  viewer: { role: "admin" | "coordinator"; instituteId: string | null },
  q: string | null,
): Promise<FeedbackRow[]> {
  const sql = db();
  if (viewer.role !== "admin" && !viewer.instituteId) return [];
  const scope = viewer.role === "admin" ? sql`` : sql`and id = ${viewer.instituteId}`;
  const like = q ? `%${q.replace(/[\\%_]/g, (c) => "\\" + c)}%` : null;
  const search = q ? sql`and (name ilike ${like} or ncid::text = ${q})` : sql``;
  const rows = await sql<{ id: string; name: string; ncid: number | null; feedback_link: string | null }[]>`
    select id::text, name, ncid, feedback_link from institutes
    where deleted_at is null ${scope} ${search}
    order by lower(name)
  `;
  return rows.map((r) => ({ id: r.id, name: r.name, ncid: r.ncid, link: r.feedback_link }));
}

export async function setFeedbackLink(id: string, link: string | null): Promise<boolean> {
  const rows = await db()`
    update institutes set feedback_link = ${link} where id = ${id} and deleted_at is null returning id
  `;
  return rows.length === 1;
}
