import "server-only";
import { listInstitutes } from "@/server/institutes";
import { EARLIEST_DATE, LIMITS, todayInIndia } from "@/server/workshop-input";

type U = { role: "admin" | "coordinator"; instituteId: string | null };

/** What the add and edit pages pass to <WorkshopForm>, depending on who is signed in. */
export async function formSetup(user: U) {
  const centres = (await listInstitutes(false)).map((c) => ({
    id: c.id,
    label: c.ncid ? `${c.name} (NCID ${c.ncid})` : c.name,
  }));
  const fixedCentre = user.role === "admin" ? null : (centres.find((c) => c.id === user.instituteId) ?? null);
  return {
    centres: user.role === "admin" ? centres : null,
    fixedCentre,
    today: todayInIndia(),
    earliest: EARLIEST_DATE,
    limits: LIMITS,
  };
}
