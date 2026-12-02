import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth";
import { getWorkshop } from "@/server/workshops";
import { updateWorkshopAction } from "../../actions";
import { ArchiveWorkshopButton } from "../../ArchiveWorkshopButton";
import { formSetup } from "../../formSetup";
import { WorkshopForm } from "../../WorkshopForm";

export const metadata = { title: "Edit workshop · Workshop Tracker" };

export default async function EditWorkshopPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  // Returns null for workshops of other centres when a coordinator asks.
  const w = await getWorkshop(id, { role: user.role, instituteId: user.instituteId });
  if (!w || w.archived) notFound();
  const setup = await formSetup(user);

  return (
    <div className="space-y-6">
      <section className="section">
        <div className="section-head">
          <h1 className="section-title">Edit workshop {w.id}</h1>
          <span className="text-sm text-white">Recorded by {w.recordedBy}</span>
        </div>
        <div className="section-body">
          <WorkshopForm
            action={updateWorkshopAction.bind(null, w.id)}
            submitLabel="Save changes"
            initial={{
              instituteId: w.instituteId,
              workshopDate: w.workshopDate,
              recordedDate: w.recordedDate,
              labsPlanned: String(w.labsPlanned),
              usageRecorded: String(w.usageRecorded),
              participants: String(w.participants),
              reportLink: w.reportLink ?? "",
              attendanceLink: w.attendanceLink ?? "",
              photosLink: w.photosLink ?? "",
            }}
            {...setup}
            fixedCentre={user.role === "admin" ? null : { id: w.instituteId, label: setup.fixedCentre?.label ?? w.centreName }}
          />
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Archive</h2>
        </div>
        <div className="section-body space-y-3">
          <p className="muted text-sm">
            Archiving removes this workshop from the list and the totals. Nothing is deleted.
          </p>
          <ArchiveWorkshopButton id={w.id} isAdmin={user.role === "admin"} />
        </div>
      </section>
    </div>
  );
}
