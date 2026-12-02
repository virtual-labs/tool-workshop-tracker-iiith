import "server-only";
import { db } from "./db";

export interface InstituteRow {
  id: string;
  name: string;
  activeUsers: number;
  createdAt: Date;
  archivedAt: Date | null;
}

export async function listInstitutes(includeArchived: boolean): Promise<InstituteRow[]> {
  const rows = await db()<
    { id: string; name: string; active_users: number; created_at: Date; deleted_at: Date | null }[]
  >`
    select i.id::text, i.name, i.created_at, i.deleted_at,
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
    activeUsers: r.active_users,
    createdAt: r.created_at,
    archivedAt: r.deleted_at,
  }));
}

export type InstituteResult = { ok: true } | { ok: false; error: string };

const isUniqueViolation = (e: unknown) =>
  typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "23505";

export async function createInstitute(name: string): Promise<InstituteResult> {
  try {
    await db()`insert into institutes (name) values (${name})`;
    return { ok: true };
  } catch (e) {
    if (isUniqueViolation(e)) return { ok: false, error: `“${name}” already exists.` };
    throw e;
  }
}

/** Archive (soft-delete). Refused while active users still belong to it. */
export async function archiveInstitute(id: string): Promise<InstituteResult> {
  const [row] = await db()<{ active_users: number }[]>`
    select count(*)::int as active_users from users
    where institute_id = ${id} and deleted_at is null
  `;
  if (row.active_users > 0) {
    const n = row.active_users;
    return {
      ok: false,
      error: `This institute still has ${n} active user${n === 1 ? "" : "s"}. Move or remove them first.`,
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
    if (isUniqueViolation(e)) {
      return { ok: false, error: "An active institute with the same name already exists." };
    }
    throw e;
  }
}
