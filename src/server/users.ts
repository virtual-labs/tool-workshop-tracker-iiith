import "server-only";
import type postgres from "postgres";
import { db } from "./db";

export type Role = "admin" | "coordinator";

export interface AppUser {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  instituteId: string | null;
}

/** The registered, non-archived user with this email, or null. */
export async function findActiveUserByEmail(email: string): Promise<AppUser | null> {
  const rows = await db()<
    { id: string; email: string; name: string | null; role: Role; institute_id: string | null }[]
  >`
    select id::text, email, name, role, institute_id::text
    from users
    where email = ${email.trim().toLowerCase()} and deleted_at is null
    limit 1
  `;
  const row = rows[0];
  return row
    ? { id: row.id, email: row.email, name: row.name, role: row.role, instituteId: row.institute_id }
    : null;
}

// ── Admin: user management ────────────────────────────────────────

export interface UserRow {
  id: string;
  email: string;
  name: string | null;
  role: Role;
  instituteId: string | null;
  instituteName: string | null;
  createdAt: Date;
  removedAt: Date | null;
}

export async function listUsers(includeRemoved: boolean): Promise<UserRow[]> {
  const rows = await db()<
    {
      id: string; email: string; name: string | null; role: Role; institute_id: string | null;
      institute_name: string | null; created_at: Date; deleted_at: Date | null;
    }[]
  >`
    select u.id::text, u.email, u.name, u.role, u.institute_id::text,
           i.name as institute_name, u.created_at, u.deleted_at
    from users u
    left join institutes i on i.id = u.institute_id
    where ${includeRemoved} or u.deleted_at is null
    order by (u.deleted_at is not null), u.role, lower(coalesce(u.name, u.email))
  `;
  return rows.map((r) => ({
    id: r.id, email: r.email, name: r.name, role: r.role, instituteId: r.institute_id,
    instituteName: r.institute_name, createdAt: r.created_at, removedAt: r.deleted_at,
  }));
}

export type UserResult = { ok: true; email: string } | { ok: false; error: string };

interface UserFields {
  email: string;
  name: string | null;
  role: Role;
  instituteId: string | null;
}

const isUniqueViolation = (e: unknown) =>
  typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "23505";

async function instituteIsActive(sql: postgres.Sql | postgres.TransactionSql, id: string) {
  const rows = await sql`select 1 from institutes where id = ${id} and deleted_at is null`;
  return rows.length === 1;
}

export async function createUser(f: UserFields): Promise<UserResult> {
  const sql = db();
  if (f.instituteId && !(await instituteIsActive(sql, f.instituteId))) {
    return { ok: false, error: "That nodal centre isn’t available. Refresh the page and try again." };
  }
  try {
    await sql`
      insert into users (email, name, role, institute_id)
      values (${f.email}, ${f.name}, ${f.role}, ${f.instituteId})
    `;
    return { ok: true, email: f.email };
  } catch (e) {
    if (isUniqueViolation(e)) return { ok: false, error: `${f.email} is already a user.` };
    throw e;
  }
}

/**
 * Guards shared by edit and remove, run inside a transaction with the admin
 * rows locked, so two admins acting at once can't both demote each other.
 */
async function lockAndCheckAdmins(
  tx: postgres.TransactionSql,
  targetId: string,
  actingUserId: string,
  losingAdmin: boolean,
): Promise<string | null> {
  const admins = await tx<{ id: string }[]>`
    select id::text from users where role = 'admin' and deleted_at is null for update
  `;
  if (!losingAdmin) return null;
  if (targetId === actingUserId) return "You can’t remove or demote yourself. Ask another admin.";
  if (admins.length <= 1 && admins.some((a) => a.id === targetId)) {
    return "This is the last admin. Add another admin first.";
  }
  return null;
}

export async function updateUser(
  id: string,
  f: Omit<UserFields, "email">,
  actingUserId: string,
): Promise<UserResult> {
  return db().begin(async (tx) => {
    const [current] = await tx<{ email: string; role: Role }[]>`
      select email, role from users where id = ${id} and deleted_at is null for update
    `;
    if (!current) return { ok: false, error: "That user no longer exists." } as const;
    const losingAdmin = current.role === "admin" && f.role !== "admin";
    const problem = await lockAndCheckAdmins(tx, id, actingUserId, losingAdmin);
    if (problem) return { ok: false, error: problem } as const;
    if (f.instituteId && !(await instituteIsActive(tx, f.instituteId))) {
      return { ok: false, error: "That nodal centre isn’t available." } as const;
    }
    await tx`
      update users set name = ${f.name}, role = ${f.role}, institute_id = ${f.instituteId},
             updated_at = now()
      where id = ${id}
    `;
    return { ok: true, email: current.email } as const;
  });
}

export async function removeUser(id: string, actingUserId: string): Promise<UserResult> {
  return db().begin(async (tx) => {
    const [current] = await tx<{ email: string; role: Role }[]>`
      select email, role from users where id = ${id} and deleted_at is null for update
    `;
    if (!current) return { ok: false, error: "That user was already removed." } as const;
    if (id === actingUserId) {
      return { ok: false, error: "You can’t remove yourself. Ask another admin." } as const;
    }
    const problem = await lockAndCheckAdmins(tx, id, actingUserId, current.role === "admin");
    if (problem) return { ok: false, error: problem } as const;
    await tx`update users set deleted_at = now(), updated_at = now() where id = ${id}`;
    return { ok: true, email: current.email } as const;
  });
}
