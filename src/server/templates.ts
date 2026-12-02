import "server-only";
import { db } from "./db";

/** Documents nodal centres download, fill in and upload (Attendance sheet, Workshop report, …). */
export interface TemplateRow {
  id: string;
  name: string;
  link: string;
  addedBy: string | null;
  createdAt: Date;
  archivedAt: Date | null;
}

export async function listTemplates(includeArchived: boolean): Promise<TemplateRow[]> {
  const rows = await db()<
    { id: string; name: string; link: string; email: string | null; created_at: Date; deleted_at: Date | null }[]
  >`
    select t.id::text, t.name, t.link, u.email, t.created_at, t.deleted_at
    from templates t left join users u on u.id = t.created_by
    where ${includeArchived} or t.deleted_at is null
    order by (t.deleted_at is not null), t.id
  `;
  return rows.map((r) => ({
    id: r.id, name: r.name, link: r.link, addedBy: r.email, createdAt: r.created_at, archivedAt: r.deleted_at,
  }));
}

export async function createTemplate(name: string, link: string, userId: string) {
  await db()`insert into templates (name, link, created_by) values (${name}, ${link}, ${userId})`;
}

export async function setTemplateArchived(id: string, archived: boolean): Promise<boolean> {
  const rows = archived
    ? await db()`update templates set deleted_at = now() where id = ${id} and deleted_at is null returning id`
    : await db()`update templates set deleted_at = null where id = ${id} and deleted_at is not null returning id`;
  return rows.length === 1;
}
