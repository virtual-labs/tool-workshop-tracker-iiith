import { z } from "zod";

/*
 * What makes a workshop record valid. Used by the server actions; the form
 * mirrors the same limits in the browser so most mistakes are caught before
 * submitting, but the server is what enforces them.
 *
 * A workshop is at one of two stages:
 *  - "planned":   date, centre, mode and labs planned only. Date may be ahead.
 *  - "completed": results recorded (usage, participants, documents). Date
 *                 must have passed. The recorded date is set automatically.
 */

/** Today's date in India (YYYY-MM-DD). The server runs in UTC, so plain `new Date()` would be a day behind after 18:30 IST. */
export function todayInIndia(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

/** The furthest ahead a workshop can be planned (two years from today, in India). */
export function latestPlanDate(): string {
  const [y, m, d] = todayInIndia().split("-");
  return `${Number(y) + 2}-${m}-${d}`;
}

export const EARLIEST_DATE = "2009-01-01"; // Virtual Labs began in 2009

export const LIMITS = {
  labsPlanned: 500,
  usageRecorded: 10_000_000,
  participants: 100_000,
} as const;

export const STAGES = ["planned", "completed"] as const;
export type Stage = (typeof STAGES)[number];

const isoDate = (label: string) =>
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, `Enter the ${label}.`)
    .refine((s) => !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s), {
      message: `The ${label} isn’t a real date.`,
    })
    .refine((s) => s >= EARLIEST_DATE, { message: `The ${label} can’t be before 2009.` });

const whole = (label: string, max: number) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, `${label} must be a whole number (0 or more).`)
    .transform(Number)
    .pipe(z.number().int().max(max, `${label}: that looks too large (more than ${max.toLocaleString("en-IN")}).`));

/** Empty is allowed here; whether it's required depends on the stage (checked below). */
const optionalWhole = (label: string, max: number) =>
  z.union([z.literal("").transform(() => null), whole(label, max)]);

const link = (label: string) =>
  z
    .string()
    .trim()
    .max(2000, `The ${label} is too long.`)
    .refine((s) => s === "" || /^https?:\/\/\S+$/i.test(s), {
      message: `The ${label} must be a full web address starting with https://`,
    })
    .transform((s) => (s === "" ? null : s));

export const workshopInput = z
  .object({
    stage: z.enum(STAGES, { message: "Say whether the workshop has already taken place." }),
    instituteId: z.string().regex(/^\d+$/, "Choose the nodal centre."),
    mode: z.enum(["online", "onsite"], { message: "Choose whether the workshop is online or onsite." }),
    workshopDate: isoDate("workshop date"),
    labsPlanned: optionalWhole("Labs planned", LIMITS.labsPlanned), // required only when recording results
    usageRecorded: optionalWhole("Usage recorded", LIMITS.usageRecorded),
    participants: optionalWhole("Participants", LIMITS.participants),
    reportLink: link("report link"),
    attendanceLink: link("attendance link"),
    photosLink: link("photographs link"),
    letterLink: link("letter link"),
  })
  .superRefine((v, ctx) => {
    const today = todayInIndia();
    if (v.stage === "completed") {
      if (v.workshopDate > today) {
        ctx.addIssue({
          code: "custom",
          path: ["workshopDate"],
          message: "Results can only be recorded once the workshop date has passed. To schedule it, choose “No, plan it”.",
        });
      }
      if (v.labsPlanned === null) ctx.addIssue({ code: "custom", path: ["labsPlanned"], message: "Enter the number of labs planned." });
      if (v.usageRecorded === null) ctx.addIssue({ code: "custom", path: ["usageRecorded"], message: "Enter the usage recorded." });
      if (v.participants === null) ctx.addIssue({ code: "custom", path: ["participants"], message: "Enter the number of participants." });
    } else if (v.workshopDate > latestPlanDate()) {
      ctx.addIssue({ code: "custom", path: ["workshopDate"], message: "Workshops can be planned up to two years ahead." });
    }
  })
  // A plan never carries results or documents, even if the browser sent some.
  .transform((v) =>
    v.stage === "planned"
      ? { ...v, usageRecorded: null, participants: null, reportLink: null, attendanceLink: null, photosLink: null, letterLink: null }
      : v,
  );

export type WorkshopInput = z.output<typeof workshopInput>;

/** The raw text of each field, as typed. Sent back to refill the form after an error. */
export type WorkshopFormValues = Record<keyof z.input<typeof workshopInput>, string>;

export const WORKSHOP_FIELDS = [
  "stage", "instituteId", "mode", "workshopDate", "labsPlanned", "usageRecorded",
  "participants", "reportLink", "attendanceLink", "photosLink", "letterLink",
] as const satisfies readonly (keyof WorkshopFormValues)[];

export function readWorkshopForm(form: FormData): WorkshopFormValues {
  return Object.fromEntries(WORKSHOP_FIELDS.map((k) => [k, String(form.get(k) ?? "")])) as WorkshopFormValues;
}
