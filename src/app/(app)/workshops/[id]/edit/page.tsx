import { notFound } from "next/navigation";
import { workshopCode } from "@/lib/workshop-id";
import { requireUser } from "@/server/auth";
import { getWorkshop } from "@/server/workshops";
import { updateWorkshopAction } from "../../actions";
import { ArchiveWorkshopButton } from "../../ArchiveWorkshopButton";
import { formatIsoDate, formSetup } from "../../formSetup";
import { StatusBadge } from "../../status";
import { WorkshopForm } from "../../WorkshopForm";

export const metadata = { title: "Edit workshop · Workshop Tracker" };

export default async function EditWorkshopPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ record?: string }>;
}) {
  const user = await requireUser();
  const [{ id }, { record }] = await Promise.all([params, searchParams]);
  if (!/^\d+$/.test(id)) notFound();
  const [w, setup] = await Promise.all([
    // Returns null for other centres' workshops when a coordinator asks.
    getWorkshop(id, { role: user.role, instituteId: user.instituteId }),
    formSetup(user),
  ]);
  if (!w || w.archived) notFound();

  const completed = w.status === "completed";
  // "Record results" on the list opens this page with ?record=1, pre-selecting that choice.
  const stage = completed || record === "1" ? "completed" : "planned";
  const code = workshopCode(w.id, !completed);
  const heading = completed ? `Edit ${code}` : record === "1" ? `Record results: ${code}` : `Edit plan: ${code}`;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="section">
        <div className="section-head">
          <h1 className="section-title">{heading}</h1>
          <StatusBadge status={w.status} />
        </div>
        <div className="section-body">
          <p className="muted mb-4 text-sm">Added by {w.recordedBy}.</p>
          <WorkshopForm
            action={updateWorkshopAction.bind(null, w.id)}
            stageChoice={completed ? "completed" : "planned"}
            initial={{
              stage,
              instituteId: w.instituteId,
              mode: w.mode ?? "",
              workshopDate: w.workshopDate,
              labsPlanned: w.labsPlanned === null ? "" : String(w.labsPlanned),
              usageRecorded: w.usageRecorded === null ? "" : String(w.usageRecorded),
              participants: w.participants === null ? "" : String(w.participants),
              reportLink: w.reportLink ?? "",
              attendanceLink: w.attendanceLink ?? "",
              photosLink: w.photosLink ?? "",
            }}
            {...setup}
            documentsRequired={user.role !== "admin"}
            recordedDate={w.recordedDate ? formatIsoDate(w.recordedDate) : `Today (${setup.todayLabel})`}
            fixedCentre={user.role === "admin" ? null : { id: w.instituteId, label: setup.fixedCentre?.label ?? w.centreName }}
          />
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">{completed ? "Archive" : "Cancel or archive"}</h2>
        </div>
        <div className="section-body space-y-3">
          <p className="muted text-sm">
            {completed
              ? "Archiving removes this workshop from the list and the totals. Nothing is deleted."
              : "If this workshop won’t happen, archive it. It leaves the list; nothing is deleted."}
          </p>
          <ArchiveWorkshopButton id={w.id} isAdmin={user.role === "admin"} />
        </div>
      </section>
    </div>
  );
}
