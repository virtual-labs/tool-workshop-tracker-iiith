import { z } from "zod";
import {
  DATE_FIELDS,
  MODES,
  NUM_FIELDS,
  SORTS,
  STATUSES,
  type WorkshopFilters,
} from "@/server/workshops";

/** Lenient: anything malformed in the address bar is ignored, never an error page. */
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).catch("").transform((s) => s || null);
const whole = z.string().regex(/^\d{1,9}$/).transform(Number).catch(NaN).transform((n) => (Number.isNaN(n) ? null : n));

const schema = z.object({
  status: z.enum(STATUSES).nullable().catch(null),
  dateField: z.enum(DATE_FIELDS).catch("workshop"),
  from: date,
  to: date,
  numField: z.enum(NUM_FIELDS).catch("participants"),
  min: whole,
  max: whole,
  q: z.string().trim().max(100).catch("").transform((s) => s || null),
  centre: z.string().regex(/^\d+$/).catch("").transform((s) => s || null),
  mode: z.enum(MODES).nullable().catch(null),
  archived: z.string().catch("").transform((s) => s === "1"),
  sort: z.enum(SORTS).catch("workshop"),
  dir: z.enum(["asc", "desc"]).catch("desc"),
  page: z.string().regex(/^\d{1,6}$/).transform(Number).catch(1),
});

export type RawParams = Record<string, string | string[] | undefined>;

export function parseFilters(raw: RawParams): WorkshopFilters {
  const flat = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : (v ?? "")]),
  );
  const { archived, ...rest } = schema.parse({
    status: null, dateField: "", from: "", to: "", numField: "", min: "", max: "", q: "", centre: "", mode: null, archived: "",
    sort: "", dir: "", page: "", ...flat,
  });
  return { ...rest, showArchived: archived };
}

/** Any filter (other than sorting, paging and archived) in use? */
export function isFiltered(f: WorkshopFilters): boolean {
  return Boolean(f.status || f.mode || f.centre || f.q || f.from || f.to || f.min !== null || f.max !== null);
}

/** Problems with the ranges that make the filter meaningless; shown above the table. */
export function rangeProblems(f: WorkshopFilters): string[] {
  const problems: string[] = [];
  if (f.from && f.to && f.from > f.to) {
    problems.push("The “From” date is after the “To” date. Swap them or change one.");
  }
  if (f.min !== null && f.max !== null && f.min > f.max) {
    problems.push("“At least” is larger than “At most”. Swap them or change one.");
  }
  return problems;
}

/** Rebuilds the page address with some values changed; drops empty and default values. */
export function hrefWith(
  f: WorkshopFilters,
  changes: Partial<Record<keyof WorkshopFilters, string | number | boolean | null>>,
) {
  const merged: Record<string, string | number | boolean | null> = { ...f, ...changes };
  const defaults: Record<string, string | number | boolean> = {
    dateField: "workshop", numField: "participants", sort: "workshop", dir: "desc", page: 1, showArchived: false,
  };
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) {
    if (v === null || v === "" || defaults[k] === v) continue;
    if (k === "showArchived") qs.set("archived", "1");
    else qs.set(k, String(v));
  }
  const s = qs.toString();
  return s ? `/workshops?${s}` : "/workshops";
}
