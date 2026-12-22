/*
 * Understands what was typed in the workshop search box.
 *
 *   191, P191, Workshop-191, Workshop-P191   → workshop ID 191
 *   886                                      → workshop ID 886 or NCID 886
 *   20-11-2026, 20/11/2026, 2026-11-20,
 *   20 Nov 2026                              → that workshop date
 *   11-2026, 11/2026, Nov 2026, November 2026 → that month
 *   anything else                            → nodal centre name, or the name or
 *                                              email of whoever added the workshop
 *
 * Name and email are always searched too, so nothing typed is ever ignored.
 */

export interface ParsedSearch {
  text: string;
  workshopId: number | null;
  ncid: number | null;
  dateFrom: string | null; // YYYY-MM-DD
  dateTo: string | null;
}

const MONTHS: Record<string, number> = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5,
  jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9,
  oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
};

const pad = (n: number) => String(n).padStart(2, "0");

/** YYYY-MM-DD if it's a real calendar day, otherwise null. */
function day(y: number, m: number, d: number): string | null {
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1) return null;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return d <= last ? `${y}-${pad(m)}-${pad(d)}` : null;
}

function month(y: number, m: number): [string, string] | null {
  if (y < 2000 || y > 2100 || m < 1 || m > 12) return null;
  return [`${y}-${pad(m)}-01`, `${y}-${pad(m)}-${pad(new Date(Date.UTC(y, m, 0)).getUTCDate())}`];
}

export function parseSearch(raw: string): ParsedSearch {
  const text = raw.trim().replace(/\s+/g, " ");
  const s = text.toLowerCase();
  const out: ParsedSearch = { text, workshopId: null, ncid: null, dateFrom: null, dateTo: null };
  let m: RegExpMatchArray | null;

  // Workshop ID with a prefix: only ever a workshop ID.
  if ((m = s.match(/^(?:workshop\s*-?\s*)?p\s*-?\s*(\d{1,9})$/)) || (m = s.match(/^workshop\s*-?\s*(\d{1,9})$/))) {
    out.workshopId = Number(m[1]);
    return out;
  }
  // A bare number: a workshop ID or an NCID.
  if ((m = s.match(/^\d{1,9}$/))) {
    out.workshopId = Number(s);
    out.ncid = Number(s);
    return out;
  }
  // Day: 20-11-2026, 20/11/2026, 20.11.2026
  if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/))) {
    const d = day(+m[3], +m[2], +m[1]);
    if (d) out.dateFrom = out.dateTo = d;
    return out;
  }
  // Day: 2026-11-20
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) {
    const d = day(+m[1], +m[2], +m[3]);
    if (d) out.dateFrom = out.dateTo = d;
    return out;
  }
  // Day: 20 Nov 2026, 20 November 2026
  if ((m = s.match(/^(\d{1,2})\s+([a-z]+),?\s+(\d{4})$/)) && MONTHS[m[2]]) {
    const d = day(+m[3], MONTHS[m[2]], +m[1]);
    if (d) out.dateFrom = out.dateTo = d;
    return out;
  }
  // Month: 11-2026, 11/2026
  if ((m = s.match(/^(\d{1,2})[-/](\d{4})$/))) {
    const r = month(+m[2], +m[1]);
    if (r) [out.dateFrom, out.dateTo] = r;
    return out;
  }
  // Month: Nov 2026, November 2026
  if ((m = s.match(/^([a-z]+),?\s+(\d{4})$/)) && MONTHS[m[1]]) {
    const r = month(+m[2], MONTHS[m[1]]);
    if (r) [out.dateFrom, out.dateTo] = r;
    return out;
  }
  return out;
}
