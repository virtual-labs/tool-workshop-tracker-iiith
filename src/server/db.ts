import "server-only";
import postgres from "postgres";
import { env } from "./env";

/**
 * One shared Postgres client per server instance.
 *
 * DATABASE_URL should be Supabase's *transaction pooler* string (port 6543),
 * which suits serverless functions that start and stop often. The transaction
 * pooler can't use prepared statements, hence `prepare: false`.
 *
 * This is a plain Postgres connection with no Supabase-specific client, so the
 * same code works against AWS RDS later (ADR 0003, ADR 0011).
 */
declare global {
  var __workshopTrackerSql: postgres.Sql | undefined;
}

export function db(): postgres.Sql {
  if (!globalThis.__workshopTrackerSql) {
    const url = env.databaseUrl();
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    globalThis.__workshopTrackerSql = postgres(url, {
      prepare: false,
      ssl: local ? false : "require",
      max: 5,
      idle_timeout: 20,
    });
  }
  return globalThis.__workshopTrackerSql;
}
