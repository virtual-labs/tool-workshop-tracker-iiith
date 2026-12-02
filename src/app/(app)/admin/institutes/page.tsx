import Link from "next/link";
import { listInstitutes } from "@/server/institutes";
import { AddInstituteForm } from "./AddInstituteForm";
import { InstituteRowActions } from "./InstituteRowActions";

export const metadata = { title: "Institutes · Workshop Tracker" };

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default async function InstitutesPage({
  searchParams,
}: {
  searchParams: Promise<{ archived?: string }>;
}) {
  const showArchived = (await searchParams).archived === "1";
  const institutes = await listInstitutes(showArchived);

  return (
    <div className="space-y-6">
      <section className="section">
        <div className="section-head">
          <h1 className="section-title">Add an institute</h1>
        </div>
        <div className="section-body">
          <AddInstituteForm />
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Institutes ({institutes.filter((i) => !i.archivedAt).length})</h2>
          <Link href={showArchived ? "/admin/institutes" : "/admin/institutes?archived=1"} className="text-sm text-white">
            {showArchived ? "Hide archived" : "Show archived"}
          </Link>
        </div>
        <div className="section-body p-0">
          {institutes.length === 0 ? (
            <p className="muted p-5">No institutes yet. Add the first one above.</p>
          ) : (
            <div className="relative overflow-x-auto">
              <table>
                <thead>
                  <tr>
                    <th scope="col" className="text-left">Name</th>
                    <th scope="col">Active users</th>
                    <th scope="col">Added</th>
                    <th scope="col">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {institutes.map((i) => (
                    <tr key={i.id} className={i.archivedAt ? "opacity-60" : undefined}>
                      <td className="text-left">
                        {i.name}
                        {i.archivedAt && (
                          <span className="ml-2 rounded-full bg-vl-tertiary px-2 py-0.5 text-xs font-semibold">
                            Archived
                          </span>
                        )}
                      </td>
                      <td>{i.activeUsers}</td>
                      <td>{dateFmt.format(i.createdAt)}</td>
                      <td>
                        <InstituteRowActions id={i.id} name={i.name} archived={Boolean(i.archivedAt)} />
                      </td>
                    </tr>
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
