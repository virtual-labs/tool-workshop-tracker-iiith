import { z } from "zod";

/*
 * What makes a workshop record valid. Used by the server actions; the forms
 * mirror the same limits in the browser so most mistakes are caught before
 * submitting, but the server is what enforces them.
 */

/** Today's date in India (YYYY-MM-DD). The server runs in UTC, so plain `new Date()` would be a day behind after 18:30 IST. */
export function todayInIndia(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

export const EARLIEST_DATE = "2009-01-01"; // Virtual Labs began in 2009

export const LIMITS = {
  labsPlanned: 500,
  usageRecorded: 10_000_000,
  participants: 100_000,
} as const;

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
    instituteId: z.string().regex(/^\d+$/, "Choose the nodal centre."),
    workshopDate: isoDate("workshop date"),
    recordedDate: isoDate("recorded date"),
    labsPlanned: whole("Labs planned", LIMITS.labsPlanned),
    usageRecorded: whole("Usage recorded", LIMITS.usageRecorded),
    participants: whole("Participants", LIMITS.participants),
    reportLink: link("report link"),
    attendanceLink: link("attendance link"),
    photosLink: link("photographs link"),
  })
  .superRefine((v, ctx) => {
    const today = todayInIndia();
    if (v.workshopDate > today) {
      ctx.addIssue({ code: "custom", path: ["workshopDate"], message: "The workshop date can’t be in the future." });
    }
    if (v.recordedDate > today) {
      ctx.addIssue({ code: "custom", path: ["recordedDate"], message: "The recorded date can’t be in the future." });
    }
    if (v.recordedDate < v.workshopDate) {
      ctx.addIssue({
        code: "custom",
        path: ["recordedDate"],
        message: "The recorded date can’t be before the workshop date.",
      });
    }
  });

export type WorkshopInput = z.output<typeof workshopInput>;

/** The raw text of each field, as typed. Sent back to refill the form after an error. */
export type WorkshopFormValues = Record<keyof z.input<typeof workshopInput>, string>;

export const WORKSHOP_FIELDS = [
  "instituteId", "workshopDate", "recordedDate", "labsPlanned", "usageRecorded",
  "participants", "reportLink", "attendanceLink", "photosLink",
] as const satisfies readonly (keyof WorkshopFormValues)[];

export function readWorkshopForm(form: FormData): WorkshopFormValues {
  return Object.fromEntries(WORKSHOP_FIELDS.map((k) => [k, String(form.get(k) ?? "")])) as WorkshopFormValues;
}
