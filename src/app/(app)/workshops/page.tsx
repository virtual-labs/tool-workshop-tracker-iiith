import Link from "next/link";
import { requireUser } from "@/server/auth";
import { listInstitutes } from "@/server/institutes";
import { listWorkshops, PAGE_SIZE } from "@/server/workshops";
import { FilterForm } from "./FilterForm";
import { hrefWith, parseFilters, rangeProblems, type RawParams } from "./params";
import { RestoreWorkshopButton } from "./RestoreWorkshopButton";
import { SortHeader } from "./SortHeader";

export const metadata = { title: "Workshops · Workshop Tracker" };

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const formatDate = (iso: string) => dateFmt.format(new Date(`${iso}T00:00:00Z`));
const numFmt = new Intl.NumberFormat("en-IN");

/** A link styled as a Tier 3 button (a <button> inside a link would be invalid HTML). */
/** The page's one Tier 1 (saffron) action, as a link. */
const primaryLink =
  "rounded-md bg-vl-primary px-4 py-2 text-sm font-semibold text-white no-underline hover:bg-[var(--vl-primary-hover)]";

const pagerLink =
  "rounded-md border border-[var(--vl-tertiary-border)] bg-vl-tertiary px-3 py-1.5 text-sm font-semibold text-vl-text no-underline hover:bg-[var(--vl-tertiary-hover)]";

function DriveLink({ href, label }: { href: string | null; label: string }) {
  if (!href) return <span className="text-vl-muted">—</span>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
      Open
    </a>
  );
}

export default async function WorkshopsPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  const raw = await searchParams;
  const f = parseFilters(raw);
  if (!isAdmin) f.showArchived = false;
  const problems = rangeProblems(f);
  const empty = { rows: [], total: 0, listed: 0, totalParticipants: 0, totalUsage: 0, page: 1, pages: 1 };
  const [list, centres] = await Promise.all([
    problems.length ? Promise.resolve(empty) : listWorkshops(f, { role: user.role, instituteId: user.instituteId }),
    isAdmin ? listInstitutes(false) : Promise.resolve([]),
  ]);
  const filtered = Boolean(f.from || f.to || f.min !== null || f.max !== null || f.q || f.centre || f.mode);
  const one = (k: string) => (typeof raw[k] === "string" && /^\d+$/.test(raw[k] as string) ? (raw[k] as string) : null);
  const saved = one("saved");
  const archivedId = one("archivedId");

  return (
    <div className="space-y-6">
      {saved && (
        <p className="success" role="status">
          Workshop {saved} saved.
        </p>
      )}
      {archivedId && (
        <p id="notice" role="status">
          Workshop {archivedId} archived.{" "}
          {isAdmin ? (
            <Link href="/workshops?archived=1">Show archived workshops</Link>
          ) : (
            "Ask an admin if it needs restoring."
          )}
        </p>
      )}
      <section className="section">
        <div className="section-head">
          <h1 className="section-title">Summary{filtered ? " (filtered)" : ""}</h1>
        </div>
        <div className="section-body">
          <dl className="grid gap-4 sm:grid-cols-3">
            {[
              ["Workshops", list.total],
              ["Participants", list.totalParticipants],
              ["Usage recorded", list.totalUsage],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg border border-vl-border bg-vl-page px-4 py-3">
                <dt className="text-xs font-bold uppercase tracking-wider text-vl-muted">{label}</dt>
                <dd className="mt-1 text-2xl font-bold text-vl-text">{numFmt.format(Number(value))}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Filters</h2>
          {filtered && (
            <Link href="/workshops" className="text-sm text-white">
              Clear filters
            </Link>
          )}
        </div>
        <div className="section-body">
          {problems.map((p) => (
            <p key={p} id="error" role="alert" className="mb-4">
              {p}
            </p>
          ))}
          {/* A GET form: every filtered view has its own shareable address. */}
          <FilterForm className="grid gap-4 lg:grid-cols-3">
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Date</legend>
              <select name="dateField" defaultValue={f.dateField} aria-label="Which date" className="w-full">
                <option value="workshop">Workshop date</option>
                <option value="recorded">Recorded date</option>
              </select>
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="text-xs text-vl-muted">From</span>
                  <input type="date" name="from" defaultValue={f.from ?? ""} className="w-full" />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-vl-muted">To</span>
                  <input type="date" name="to" defaultValue={f.to ?? ""} className="w-full" />
                </label>
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Number</legend>
              <select name="numField" defaultValue={f.numField} aria-label="Which number" className="w-full">
                <option value="participants">Participants</option>
                <option value="usage">Usage recorded</option>
                <option value="labs">Labs planned</option>
              </select>
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="text-xs text-vl-muted">At least</span>
                  <input type="number" name="min" min={0} defaultValue={f.min ?? ""} className="w-full" />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-vl-muted">At most</span>
                  <input type="number" name="max" min={0} defaultValue={f.max ?? ""} className="w-full" />
                </label>
              </div>
            </fieldset>

            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Search</legend>
              <select name="mode" defaultValue={f.mode ?? ""} aria-label="Mode" className="w-full">
                <option value="">Online and onsite</option>
                <option value="online">Online only</option>
                <option value="onsite">Onsite only</option>
              </select>
              {isAdmin && (
                <select name="centre" defaultValue={f.centre ?? ""} aria-label="Nodal centre" className="w-full">
                  <option value="">All nodal centres</option>
                  {centres.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                      {c.ncid ? ` (${c.ncid})` : ""}
                    </option>
                  ))}
                </select>
              )}
              <label className="block space-y-1">
                <span className="text-xs text-vl-muted">
                  {isAdmin ? "Nodal centre name, NCID or email" : "Email of the person who recorded it"}
                </span>
                <input type="search" name="q" defaultValue={f.q ?? ""} maxLength={100} className="w-full" />
              </label>
            </fieldset>

            {f.showArchived && <input type="hidden" name="archived" value="1" />}
            {f.sort !== "workshop" && <input type="hidden" name="sort" value={f.sort} />}
            {f.dir !== "desc" && <input type="hidden" name="dir" value={f.dir} />}
            <div className="lg:col-span-3">
              {/* Tier 2: "Add workshop" is this screen's one saffron button */}
              <button type="submit" className="secondary">
                Apply filters
              </button>
            </div>
          </FilterForm>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">
            Workshops ({numFmt.format(list.total)})
          </h2>
          <div className="flex items-center gap-4">
            {isAdmin && (
              <Link href={hrefWith(f, { showArchived: !f.showArchived, page: 1 })} className="text-sm text-white">
                {f.showArchived ? "Hide archived" : "Show archived"}
              </Link>
            )}
            <Link href="/workshops/new" className={primaryLink}>
              Add workshop
            </Link>
          </div>
        </div>
        <div className="section-body p-0">
          {problems.length ? (
            <p className="muted p-5">Fix the filter above to see workshops.</p>
          ) : list.listed === 0 ? (
            <p className="muted p-5">
              {filtered ? "No workshops match these filters." : "No workshops recorded yet. Use “Add workshop” to record the first one."}
            </p>
          ) : (
            <div className="relative overflow-x-auto">
              <table>
                <thead>
                  <tr>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                    <SortHeader f={f} col="id" label="No." />
                    <SortHeader f={f} col="ncid" label="NCID" />
                    <th scope="col">Mode</th>
                    <SortHeader f={f} col="centre" label="Nodal centre" left />
                    <SortHeader f={f} col="email" label="Recorded by" left />
                    <SortHeader f={f} col="workshop" label="Workshop date" />
                    <SortHeader f={f} col="recorded" label="Recorded date" />
                    <SortHeader f={f} col="labs" label="Labs planned" />
                    <SortHeader f={f} col="usage" label="Usage recorded" />
                    <SortHeader f={f} col="participants" label="Participants" />
                    <th scope="col">Report</th>
                    <th scope="col">Attendance</th>
                    <th scope="col">Photos</th>
                    <th scope="col">Letter</th>
                  </tr>
                </thead>
                <tbody>
                  {list.rows.map((w) => (
                    <tr key={w.id} className={w.archived ? "opacity-60" : undefined}>
                      <td>
                        {w.archived ? (
                          isAdmin && <RestoreWorkshopButton id={w.id} />
                        ) : (
                          <Link href={`/workshops/${w.id}/edit`} className={pagerLink} aria-label={`Edit workshop ${w.id}`}>
                            Edit
                          </Link>
                        )}
                      </td>
                      <td>
                        {w.id}
                        {w.archived && (
                          <span className="ml-1 block rounded-full bg-vl-tertiary px-2 py-0.5 text-[10px] font-semibold">
                            Archived
                          </span>
                        )}
                      </td>
                      <td>{w.ncid ?? "—"}</td>
                      <td>{w.mode ? (w.mode === "online" ? "Online" : "Onsite") : <span className="text-vl-muted">—</span>}</td>
                      <td className="min-w-48 text-left">{w.centre}</td>
                      <td className="text-left text-sm">{w.recordedBy}</td>
                      <td className="whitespace-nowrap">{formatDate(w.workshopDate)}</td>
                      <td className="whitespace-nowrap">{formatDate(w.recordedDate)}</td>
                      <td>{numFmt.format(w.labsPlanned)}</td>
                      <td>{numFmt.format(w.usageRecorded)}</td>
                      <td>{numFmt.format(w.participants)}</td>
                      <td><DriveLink href={w.reportLink} label={`Report for workshop ${w.id}`} /></td>
                      <td><DriveLink href={w.attendanceLink} label={`Attendance for workshop ${w.id}`} /></td>
                      <td><DriveLink href={w.photosLink} label={`Photographs or screenshot for workshop ${w.id}`} /></td>
                      <td><DriveLink href={w.letterLink} label={`Head-of-college letter for workshop ${w.id}`} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {list.pages > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-between gap-3 border-t border-vl-border px-4 py-3">
              {list.page > 1 ? (
                <Link href={hrefWith(f, { page: list.page - 1 })} className={pagerLink}>
                  ← Previous
                </Link>
              ) : <span />}
              <span className="text-sm text-vl-muted">
                Showing {(list.page - 1) * PAGE_SIZE + 1}–{Math.min(list.page * PAGE_SIZE, list.listed)} of {numFmt.format(list.listed)}
              </span>
              {list.page < list.pages ? (
                <Link href={hrefWith(f, { page: list.page + 1 })} className={pagerLink}>
                  Next →
                </Link>
              ) : <span />}
            </nav>
          )}
        </div>
      </section>
    </div>
  );
}
