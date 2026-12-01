// Applies db/migrations/*.sql in order, skipping ones already recorded in
// schema_migrations. Each file runs in its own transaction.
//
//   DATABASE_URL=... npm run db:migrate
//
// Uses the Supabase *session* pooler or direct connection (port 5432), not the
// transaction pooler (6543), because migrations need a stable session.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";

const url = process.env.MIGRATE_DATABASE_URL ?? process.env.DATABASE_URL;
if (!url) {
  console.error("Set MIGRATE_DATABASE_URL (or DATABASE_URL) first. See .env.example.");
  process.exit(1);
}

const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
const sql = postgres(url, { max: 1, ssl: local ? false : "require", onnotice: () => {} });
const dir = path.join(process.cwd(), "db", "migrations");

try {
  await sql`create table if not exists schema_migrations (
    version text primary key, applied_at timestamptz not null default now())`;
  const done = new Set((await sql`select version from schema_migrations`).map((r) => r.version));
  const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();

  let applied = 0;
  for (const file of files) {
    const version = file.replace(/\.sql$/, "");
    if (done.has(version)) continue;
    console.log(`→ applying ${file}`);
    const body = await readFile(path.join(dir, file), "utf8");
    await sql.begin(async (tx) => {
      await tx.unsafe(body);
      await tx`insert into schema_migrations (version) values (${version}) on conflict do nothing`;
    });
    applied++;
  }
  console.log(applied ? `✓ ${applied} migration(s) applied` : "✓ database is up to date");
} catch (err) {
  console.error("✗ migration failed:", err.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
