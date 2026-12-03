import "server-only";
import { listInstitutes } from "@/server/institutes";
import { EARLIEST_DATE, LIMITS, latestPlanDate, todayInIndia } from "@/server/workshop-input";

type U = { role: "admin" | "coordinator"; instituteId: string | null };

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
/** "2026-11-20" → "20 Nov 2026" */
export const formatIsoDate = (iso: string) => dateFmt.format(new Date(`${iso}T00:00:00Z`));

/** What the add and edit pages pass to <WorkshopForm>, depending on who is signed in. */
export async function formSetup(user: U) {
  const centres = (await listInstitutes(false)).map((c) => ({
    id: c.id,
    label: c.ncid ? `${c.name} (NCID ${c.ncid})` : c.name,
  }));
  const fixedCentre = user.role === "admin" ? null : (centres.find((c) => c.id === user.instituteId) ?? null);
  const today = todayInIndia();
  return {
    centres: user.role === "admin" ? centres : null,
    fixedCentre,
    today,
    todayLabel: formatIsoDate(today),
    latestPlanDate: latestPlanDate(),
    earliest: EARLIEST_DATE,
    limits: LIMITS,
  };
}
