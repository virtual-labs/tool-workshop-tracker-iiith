import Link from "next/link";
import { requireUser } from "@/server/auth";
import { listFeedbackLinks } from "@/server/institutes";
import { CopyLinkButton } from "./CopyLinkButton";
import { FeedbackRowEditor } from "./FeedbackRowEditor";

export const metadata = { title: "Feedback links · Workshop Tracker" };

export default async function FeedbackPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  const q = isAdmin ? ((await searchParams).q ?? "").trim().slice(0, 100) || null : null;
  const rows = await listFeedbackLinks({ role: user.role, instituteId: user.instituteId }, q);

  if (!isAdmin) {
    const mine = rows[0];
    return (
      <section className="section">
        <div className="section-head">
          <h1 className="section-title">Feedback form</h1>
        </div>
        <div className="section-body space-y-4">
          {!mine ? (
            <p id="error" role="alert">Your account isn’t linked to a nodal centre. Ask an admin to fix it.</p>
          ) : mine.link ? (
            <>
              <p>
                Share this Google Form with participants at the end of each workshop from{" "}
                <strong>{mine.name}</strong>.
              </p>
              <p className="break-all rounded-md border border-vl-border bg-vl-page px-3 py-2 text-sm">{mine.link}</p>
              <div className="flex flex-wrap items-center gap-3">
                {/* Tier 1: the one primary action on this screen */}
                <CopyLinkButton link={mine.link} />
                <a href={mine.link} target="_blank" rel="noopener noreferrer">
                  Open the form
                </a>
              </div>
            </>
          ) : (
            <p className="muted">No feedback form has been set for {mine.name} yet. Ask an admin to add it.</p>
          )}
        </div>
      </section>
    );
  }

  const withLink = rows.filter((r) => r.link).length;
  return (
    <section className="section">
      <div className="section-head">
        <h1 className="section-title">Feedback links</h1>
        <span className="text-sm text-white">
          {withLink} of {rows.length} set
        </span>
      </div>
      <div className="section-body p-0">
        <form method="get" className="flex flex-col gap-2 p-4 sm:flex-row sm:items-end">
          <label className="block flex-1 space-y-1">
            <span className="text-sm font-semibold">Search</span>
            <input type="search" name="q" defaultValue={q ?? ""} maxLength={100} placeholder="Nodal centre name or NCID" className="w-full" />
          </label>
          <button type="submit" className="secondary">Search</button>
          {q && (
            <Link href="/feedback" className="self-center text-sm">
              Clear
            </Link>
          )}
        </form>
        {rows.length === 0 ? (
          <p className="muted p-5">{q ? "No nodal centres match that search." : "No nodal centres yet."}</p>
        ) : (
          <div className="relative overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th scope="col" className="text-left">Nodal centre</th>
                  <th scope="col">NCID</th>
                  <th scope="col">Feedback form</th>
                  <th scope="col"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <FeedbackRowEditor key={r.id} {...r} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
