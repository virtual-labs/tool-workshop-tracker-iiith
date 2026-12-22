import { workshopCode } from "@/lib/workshop-id";
import { currentUser } from "@/server/auth";
import { exportWorkshops, type WorkshopListRow } from "@/server/workshops";
import { parseFilters, rangeProblems } from "../params";

/*
 * "Download as spreadsheet": the workshops matching the current filters, as a
 * CSV file that opens in Google Sheets or Excel. Same filters and the same
 * role rules as the list (coordinators get only their own centre's rows).
 */

const STATUS = { scheduled: "Scheduled", due: "Results due", completed: "Completed" } as const;

const COLUMNS: [string, (w: WorkshopListRow) => string | number | null][] = [
  ["Workshop ID", (w) => workshopCode(w.id, w.status !== "completed")],
  ["Status", (w) => (w.archived ? "Archived" : STATUS[w.status])],
  ["Workshop date", (w) => w.workshopDate],
  ["Nodal centre", (w) => w.centre],
  ["NCID", (w) => w.ncid],
  ["Mode", (w) => (w.mode ? (w.mode === "online" ? "Online" : "Onsite") : null)],
  ["Labs planned", (w) => w.labsPlanned],
  ["Usage recorded", (w) => w.usageRecorded],
  ["Participants", (w) => w.participants],
  ["Workshop attendance sheet", (w) => w.attendanceLink],
  ["Photographs / screenshot", (w) => w.photosLink],
  ["Workshop report", (w) => w.reportLink],
  ["Recorded date", (w) => w.recordedDate],
  ["Added by", (w) => w.recordedByName],
  ["Added by (email)", (w) => w.recordedBy],
];

/**
 * One CSV cell. Text starting with = + - @ is prefixed with ' so a spreadsheet
 * shows it as text instead of running it as a formula ("CSV injection").
 */
function cell(v: string | number | null): string {
  if (v === null) return "";
  if (typeof v === "number") return String(v);
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return new Response("Sign in first.", { status: 401 });

  const params = Object.fromEntries(new URL(request.url).searchParams);
  const f = parseFilters(params);
  if (user.role !== "admin") f.showArchived = false;
  const problems = rangeProblems(f);
  if (problems.length) return new Response(problems.join(" "), { status: 400 });

  const rows = await exportWorkshops(f, { role: user.role, instituteId: user.instituteId });
  const lines = [
    COLUMNS.map(([h]) => cell(h)).join(","),
    ...rows.map((w) => COLUMNS.map(([, get]) => cell(get(w))).join(",")),
  ];
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  // The BOM (\uFEFF) makes Excel read the file as UTF-8, so names with accents display correctly.
  return new Response("\uFEFF" + lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="workshops-${today}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
