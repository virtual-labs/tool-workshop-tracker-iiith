import Link from "next/link";
import { requireUser } from "@/server/auth";
import { listWorkshops, PAGE_SIZE, type Status, type WorkshopListRow } from "@/server/workshops";
import { hrefWith, isFiltered, parseFilters, rangeProblems, type RawParams } from "./params";
import { RestoreWorkshopButton } from "./RestoreWorkshopButton";
import { SortHeader } from "./SortHeader";
import { StatusBadge, STATUS_LABEL, STATUS_STYLE } from "./status";

export const metadata = { title: "Workshops · Workshop Tracker" };

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const formatDate = (iso: string) => dateFmt.format(new Date(`${iso}T00:00:00Z`));
const numFmt = new Intl.NumberFormat("en-IN");
const num = (n: number | null) => (n === null ? <span className="text-vl-muted">—</span> : numFmt.format(n));

/** The page's one Tier 1 (saffron) action, as a link. */
const primaryLink =
  "inline-block rounded-md bg-vl-primary px-4 py-2 text-sm font-semibold text-white no-underline hover:bg-[var(--vl-primary-hover)]";
/** Tier 3 look, for links (a <button> inside a link would be invalid HTML). */
const tertiaryLink =
  "inline-block whitespace-nowrap rounded-md border border-[var(--vl-tertiary-border)] bg-vl-tertiary px-3 py-1.5 text-sm font-semibold text-vl-text no-underline hover:bg-[var(--vl-tertiary-hover)]";
/** Tier 4 look on the navy section header. */
const headerLink =
  "inline-block rounded-md border border-white/60 bg-white/10 px-3 py-1.5 text-sm font-semibold text-white no-underline hover:bg-white/20";

/** The four documents in one compact cell. Labels follow the workshop's mode. */
function Documents({ w }: { w: WorkshopListRow }) {
  if (w.status !== "completed") return <span className="text-vl-muted">—</span>;
  const docs: [string, string | null][] = [
    ["Attendance", w.attendanceLink],
    [w.mode === "online" ? "Screenshot" : "Photos", w.photosLink],
    ["Letter", w.letterLink],
    ["Report", w.reportLink],
  ];
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-left text-xs whitespace-nowrap">
      {docs.map(([label, href]) => (
        <li key={label}>
          {href ? (
            <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`${label} for workshop ${w.id}`}>
              {label}
            </a>
          ) : (
            <span className="text-vl-muted" title="Not linked yet">
              {label} <span aria-hidden="true">—</span>
              <span className="sr-only"> not linked yet</span>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

function RowAction({ w, isAdmin }: { w: WorkshopListRow; isAdmin: boolean }) {
  if (w.archived) return isAdmin ? <RestoreWorkshopButton id={w.id} /> : null;
  const [label, href] =
    w.status === "due"
      ? ["Record results", `/workshops/${w.id}/edit?record=1`]
      : w.status === "scheduled"
        ? ["Edit plan", `/workshops/${w.id}/edit`]
        : ["Edit", `/workshops/${w.id}/edit`];
  return (
    <Link href={href} className={tertiaryLink} aria-label={`${label}: workshop ${w.id}`}>
      {label}
    </Link>
  );
}

export default async function WorkshopsPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  const raw = await searchParams;
  const f = parseFilters(raw);
  if (!isAdmin) f.showArchived = false;
  const problems = rangeProblems(f);
  const list = problems.length
    ? null
    : await listWorkshops(f, { role: user.role, instituteId: user.instituteId });
  const filtered = isFiltered(f);
  const one = (k: string) => (typeof raw[k] === "string" && /^\d+$/.test(raw[k] as string) ? (raw[k] as string) : null);
  const saved = one("saved");
  const archivedId = one("archivedId");
  const exportHref = hrefWith(f, { page: 1 }).replace("/workshops", "/workshops/export");

  return (
    <div className="space-y-6">
      {saved && <p className="success" role="status">Workshop {saved} saved.</p>}
      {archivedId && (
        <p id="notice" role="status">
          Workshop {archivedId} archived.{" "}
          {isAdmin ? <Link href="/workshops?archived=1">Show archived workshops</Link> : "Ask an admin if it needs restoring."}
        </p>
      )}
      {problems.map((p) => (
        <p key={p} id="error" role="alert">
          {p} Change it in the filters on the left.
        </p>
      ))}

      <section className="section">
        <div className="section-head">
          <h1 className="section-title">Totals: {filtered ? "filtered workshops" : "all workshops"}</h1>
          {filtered && (
            <Link href="/workshops" className="text-sm text-white">
              Clear filters
            </Link>
          )}
        </div>
        <div className="section-body space-y-4">
          <dl className="grid gap-4 sm:grid-cols-3">
            {(
              [
                ["Completed workshops", list?.completed ?? 0],
                ["Participants", list?.totalParticipants ?? 0],
                ["Usage recorded", list?.totalUsage ?? 0],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="rounded-lg border border-vl-border bg-vl-page px-4 py-3">
                <dt className="text-xs font-bold uppercase tracking-wider text-vl-muted">{label}</dt>
                <dd className="mt-1 text-2xl font-bold text-vl-text">{numFmt.format(value)}</dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-vl-muted">
            Participants and usage count completed workshops only. Select a status to show just those workshops:
          </p>
          <nav aria-label="Filter by status" className="flex flex-wrap gap-3">
            {(["scheduled", "due", "completed"] as Status[]).map((s) => {
              const active = f.status === s;
              return (
                <Link
                  key={s}
                  href={hrefWith(f, { status: active ? null : s, page: 1 })}
                  aria-current={active ? "true" : undefined}
                  className={`rounded-lg border-2 px-4 py-2 text-sm font-semibold text-vl-text no-underline ${STATUS_STYLE[s]} ${
                    active ? "border-vl-primary" : "border-transparent"
                  }`}
                >
                  {STATUS_LABEL[s]}: {numFmt.format(list?.byStatus[s] ?? 0)}
                </Link>
              );
            })}
          </nav>
        </div>
      </section>

      <section className="section">
        <div className="section-head flex-wrap gap-3">
          <h2 className="section-title">
            Workshops ({numFmt.format(list?.listed ?? 0)}){f.status ? `: ${STATUS_LABEL[f.status]}` : ""}
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <Link href={hrefWith(f, { showArchived: !f.showArchived, page: 1 })} className="text-sm text-white">
                {f.showArchived ? "Hide archived" : "Show archived"}
              </Link>
            )}
            {list && list.listed > 0 && (
              <a href={exportHref} className={headerLink} download>
                Download as spreadsheet
              </a>
            )}
            <Link href="/workshops/new" className={primaryLink}>
              Add workshop
            </Link>
          </div>
        </div>
        <div className="section-body p-0">
          {!list ? (
            <p className="muted p-5">Fix the filter on the left to see workshops.</p>
          ) : list.listed === 0 ? (
            <p className="muted p-5">
              {filtered ? "No workshops match these filters." : "No workshops yet. Use “Add workshop” to plan or record one."}
            </p>
          ) : (
            <div className="relative overflow-x-auto">
              <table>
                <thead>
                  <tr>
                    <th scope="col"><span className="sr-only">Actions</span></th>
                    <SortHeader f={f} col="id" label="No." />
                    <SortHeader f={f} col="status" label="Status" />
                    <SortHeader f={f} col="workshop" label="Workshop date" />
                    {/* Coordinators only ever see their own centre, so the column would repeat one name. */}
                    {isAdmin && <SortHeader f={f} col="centre" label="Nodal centre" left />}
                    <th scope="col">Mode</th>
                    <SortHeader f={f} col="labs" label="Labs planned" />
                    <SortHeader f={f} col="usage" label="Usage" />
                    <SortHeader f={f} col="participants" label="Participants" />
                    <th scope="col" className="text-left">Documents</th>
                    <SortHeader f={f} col="recorded" label="Recorded" left />
                  </tr>
                </thead>
                <tbody>
                  {list.rows.map((w) => (
                    <tr key={w.id} className={w.archived ? "opacity-60" : undefined}>
                      <td><RowAction w={w} isAdmin={isAdmin} /></td>
                      <td>{w.id}</td>
                      <td>{w.archived ? <span className="text-xs font-semibold">Archived</span> : <StatusBadge status={w.status} />}</td>
                      <td className="whitespace-nowrap">{formatDate(w.workshopDate)}</td>
                      {isAdmin && (
                        <td className="min-w-44 text-left">
                          {w.centre}
                          {w.ncid && <span className="block text-xs text-vl-muted">NCID {w.ncid}</span>}
                        </td>
                      )}
                      <td>{w.mode ? (w.mode === "online" ? "Online" : "Onsite") : <span className="text-vl-muted">—</span>}</td>
                      <td>{num(w.labsPlanned)}</td>
                      <td>{num(w.usageRecorded)}</td>
                      <td>{num(w.participants)}</td>
                      <td><Documents w={w} /></td>
                      <td className="text-left text-sm">
                        {w.recordedDate ? (
                          <>
                            <span className="whitespace-nowrap">{formatDate(w.recordedDate)}</span>
                            <span className="block break-all text-xs text-vl-muted">{w.recordedBy}</span>
                          </>
                        ) : (
                          <span className="text-xs text-vl-muted">Planned by {w.recordedBy}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {list && list.pages > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-between gap-3 border-t border-vl-border px-4 py-3">
              {list.page > 1 ? <Link href={hrefWith(f, { page: list.page - 1 })} className={tertiaryLink}>← Previous</Link> : <span />}
              <span className="text-sm text-vl-muted">
                Showing {(list.page - 1) * PAGE_SIZE + 1}–{Math.min(list.page * PAGE_SIZE, list.listed)} of {numFmt.format(list.listed)}
              </span>
              {list.page < list.pages ? <Link href={hrefWith(f, { page: list.page + 1 })} className={tertiaryLink}>Next →</Link> : <span />}
            </nav>
          )}
        </div>
      </section>
    </div>
  );
}
