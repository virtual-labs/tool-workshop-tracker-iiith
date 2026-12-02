import { z } from "zod";
import {
  DATE_FIELDS,
  NUM_FIELDS,
  SORTS,
  type WorkshopFilters,
} from "@/server/workshops";

/** Lenient: anything invalid in the address bar is ignored, never an error page. */
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).catch("").transform((s) => s || null);
const whole = z.string().regex(/^\d{1,9}$/).transform(Number).catch(NaN).transform((n) => (Number.isNaN(n) ? null : n));

const schema = z.object({
  dateField: z.enum(DATE_FIELDS).catch("workshop"),
  from: date,
  to: date,
  numField: z.enum(NUM_FIELDS).catch("participants"),
  min: whole,
  max: whole,
  q: z.string().trim().max(100).catch("").transform((s) => s || null),
  centre: z.string().regex(/^\d+$/).catch("").transform((s) => s || null),
  sort: z.enum(SORTS).catch("workshop"),
  dir: z.enum(["asc", "desc"]).catch("desc"),
  page: z.string().regex(/^\d{1,6}$/).transform(Number).catch(1),
});

export type RawParams = Record<string, string | string[] | undefined>;

export function parseFilters(raw: RawParams): WorkshopFilters {
  const flat = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : (v ?? "")]),
  );
  return schema.parse({
    dateField: "", from: "", to: "", numField: "", min: "", max: "", q: "", centre: "",
    sort: "", dir: "", page: "", ...flat,
  });
}

/** Rebuilds the page address with some values changed; drops empty and default values. */
export function hrefWith(f: WorkshopFilters, changes: Partial<Record<keyof WorkshopFilters, string | number | null>>) {
  const merged: Record<string, string | number | null> = { ...f, ...changes };
  const defaults: Record<string, string | number> = { dateField: "workshop", numField: "participants", sort: "workshop", dir: "desc", page: 1 };
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(merged)) {
    if (v === null || v === "" || defaults[k] === v) continue;
    qs.set(k, String(v));
  }
  const s = qs.toString();
  return s ? `/workshops?${s}` : "/workshops";
}
