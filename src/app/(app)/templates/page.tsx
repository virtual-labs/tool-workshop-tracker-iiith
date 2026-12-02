import Link from "next/link";
import { requireUser } from "@/server/auth";
import { listTemplates } from "@/server/templates";
import { AddTemplateForm } from "./AddTemplateForm";
import { TemplateArchiveButton } from "./TemplateArchiveButton";

export const metadata = { title: "Templates · Workshop Tracker" };

export default async function TemplatesPage({ searchParams }: { searchParams: Promise<{ archived?: string }> }) {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  const showArchived = isAdmin && (await searchParams).archived === "1";
  const templates = await listTemplates(showArchived);

  return (
    <div className="space-y-6">
      <section className="section">
        <div className="section-head">
          <h1 className="section-title">Templates ({templates.filter((t) => !t.archivedAt).length})</h1>
          {isAdmin && (
            <Link href={showArchived ? "/templates" : "/templates?archived=1"} className="text-sm text-white">
              {showArchived ? "Hide archived" : "Show archived"}
            </Link>
          )}
        </div>
        <div className="section-body p-0">
          <p className="muted px-5 pt-4 text-sm">
            Download a template, fill it in, upload it to Google Drive, and paste its link into the workshop record.
          </p>
          {templates.length === 0 ? (
            <p className="muted p-5">No templates yet.</p>
          ) : (
            <div className="relative overflow-x-auto">
              <table>
                <thead>
                  <tr>
                    <th scope="col">No.</th>
                    <th scope="col" className="text-left">Name</th>
                    <th scope="col">Template</th>
                    {isAdmin && (
                      <th scope="col">
                        <span className="sr-only">Actions</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {templates.map((t, i) => (
                    <tr key={t.id} className={t.archivedAt ? "opacity-60" : undefined}>
                      <td>{i + 1}</td>
                      <td className="text-left">
                        {t.name}
                        {t.archivedAt && <span className="ml-2 rounded-full bg-vl-tertiary px-2 py-0.5 text-xs font-semibold">Archived</span>}
                      </td>
                      <td>
                        <a href={t.link} target="_blank" rel="noopener noreferrer" aria-label={`Open template: ${t.name}`}>
                          Open
                        </a>
                      </td>
                      {isAdmin && (
                        <td>
                          <TemplateArchiveButton id={t.id} name={t.name} archived={Boolean(t.archivedAt)} />
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Add a template</h2>
        </div>
        <div className="section-body">
          <AddTemplateForm />
          {!isAdmin && <p className="muted mt-3 text-xs">Only admins can archive templates.</p>}
        </div>
      </section>
    </div>
  );
}
