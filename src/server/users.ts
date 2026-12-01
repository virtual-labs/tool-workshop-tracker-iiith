import "server-only";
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
