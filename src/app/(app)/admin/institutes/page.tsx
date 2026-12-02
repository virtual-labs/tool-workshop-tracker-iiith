import Link from "next/link";
import { listInstitutes } from "@/server/institutes";
import { AddInstituteForm } from "./AddInstituteForm";
import { InstituteRow } from "./InstituteRowActions";

export const metadata = { title: "Nodal centres · Workshop Tracker" };

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default async function InstitutesPage({
  searchParams,
}: {
  searchParams: Promise<{ archived?: string }>;
}) {
  const showArchived = (await searchParams).archived === "1";
  const centres = await listInstitutes(showArchived);
  const missingNcid = centres.filter((c) => !c.archivedAt && c.ncid === null).length;

  return (
    <div className="space-y-6">
      <section className="section">
        <div className="section-head">
          <h1 className="section-title">Add a nodal centre</h1>
        </div>
        <div className="section-body">
          <AddInstituteForm />
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Nodal centres ({centres.filter((c) => !c.archivedAt).length})</h2>
          <Link href={showArchived ? "/admin/institutes" : "/admin/institutes?archived=1"} className="text-sm text-white">
            {showArchived ? "Hide archived" : "Show archived"}
          </Link>
        </div>
        <div className="section-body p-0">
          {missingNcid > 0 && (
            <p id="notice" role="note" className="m-4">
              {missingNcid} nodal centre{missingNcid === 1 ? " has" : "s have"} no NCID yet. Use Edit to add {missingNcid === 1 ? "it" : "them"}.
            </p>
          )}
          {centres.length === 0 ? (
            <p className="muted p-5">No nodal centres yet. Add the first one above.</p>
          ) : (
            <div className="relative overflow-x-auto">
              <table>
                <thead>
                  <tr>
                    <th scope="col" className="text-left">Name</th>
                    <th scope="col">NCID</th>
                    <th scope="col">Active users</th>
                    <th scope="col">Added</th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {centres.map((c) => (
                    <InstituteRow
                      key={c.id}
                      centre={{
                        id: c.id,
                        name: c.name,
                        ncid: c.ncid,
                        activeUsers: c.activeUsers,
                        added: dateFmt.format(c.createdAt),
                        archived: Boolean(c.archivedAt),
                      }}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
