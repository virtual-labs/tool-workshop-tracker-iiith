import { requireUser } from "@/server/auth";
import { createWorkshopAction } from "../actions";
import { formSetup } from "../formSetup";
import { WorkshopForm } from "../WorkshopForm";

export const metadata = { title: "Add workshop · Workshop Tracker" };

export default async function NewWorkshopPage() {
  const user = await requireUser();
  const setup = await formSetup(user);
  return (
    <section className="section">
      <div className="section-head">
        <h1 className="section-title">Add a workshop</h1>
      </div>
      <div className="section-body">
        {user.role !== "admin" && !setup.fixedCentre ? (
          <p id="error" role="alert">Your account isn’t linked to a nodal centre. Ask an admin to fix it.</p>
        ) : (
          <WorkshopForm
            action={createWorkshopAction}
            submitLabel="Add workshop"
            initial={{
              instituteId: setup.fixedCentre?.id ?? "",
              mode: "",
              workshopDate: "",
              labsPlanned: "",
              usageRecorded: "",
              participants: "",
              reportLink: "",
              attendanceLink: "",
              photosLink: "",
              letterLink: "",
            }}
            {...setup}
            recordedDate={`Today (${setup.todayLabel})`}
          />
        )}
      </div>
    </section>
  );
}
