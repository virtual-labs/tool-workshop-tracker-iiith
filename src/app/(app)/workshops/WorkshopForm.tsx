"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import type { WorkshopFormValues } from "@/server/workshop-input";
import type { WorkshopFormState } from "./actions";

type Action = (prev: WorkshopFormState, form: FormData) => Promise<WorkshopFormState>;

interface Props {
  action: Action;
  submitLabel: string;
  initial: WorkshopFormValues;
  /** Admins choose; coordinators get their own centre, shown read-only. */
  centres: { id: string; label: string }[] | null;
  fixedCentre: { id: string; label: string } | null;
  today: string;
  earliest: string;
  limits: { labsPlanned: number; usageRecorded: number; participants: number };
}

export function WorkshopForm(props: Props) {
  const [state, action, pending] = useActionState<WorkshopFormState, FormData>(props.action, null);
  const values = state?.values ?? props.initial;
  return (
    <form action={action} noValidate={false} className="space-y-5">
      {state?.message && (
        <p id="error" role="alert">
          {state.message}
        </p>
      )}
      {/* Remount with the submitted values after each response (React clears forms on submit). */}
      <Fields key={state?.formKey ?? 0} {...props} values={values} errors={state?.fieldErrors ?? {}} />
      <div className="flex flex-wrap items-center gap-3 border-t border-vl-border pt-4">
        {/* Tier 1: the one primary action on this screen */}
        <button type="submit" disabled={pending}>
          {pending ? "Saving…" : props.submitLabel}
        </button>
        <Link
          href="/workshops"
          className="rounded-md border border-[var(--vl-tertiary-border)] bg-vl-tertiary px-4 py-2 text-sm font-semibold text-vl-text no-underline"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}

function Fields({
  values,
  errors,
  centres,
  fixedCentre,
  today,
  earliest,
  limits,
}: Props & { values: WorkshopFormValues; errors: Partial<Record<keyof WorkshopFormValues, string>> }) {
  // Kept in state so the recorded date's earliest allowed day follows the workshop date.
  const [workshopDate, setWorkshopDate] = useState(values.workshopDate);

  const field = (name: keyof WorkshopFormValues) => ({
    name,
    id: `f-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `e-${name}` : `h-${name}`,
  });
  const label = "block text-sm font-semibold";

  return (
    <>
      <fieldset className="space-y-4">
        <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-vl-muted">Where and when</legend>
        <div className="space-y-1">
          <label htmlFor="f-instituteId" className={label}>Nodal centre</label>
          {fixedCentre ? (
            <>
              <input type="hidden" name="instituteId" value={fixedCentre.id} />
              <p id="f-instituteId" className="rounded-md border border-vl-border bg-vl-page px-3 py-2">
                {fixedCentre.label}
              </p>
              <p className="text-xs text-vl-muted">Your nodal centre. Ask an admin if this is wrong.</p>
            </>
          ) : (
            <select {...field("instituteId")} defaultValue={values.instituteId} required className="w-full">
              <option value="">Choose a nodal centre…</option>
              {centres?.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          )}
          <FieldNote name="instituteId" errors={errors} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="f-workshopDate" className={label}>Workshop date</label>
            <input
              {...field("workshopDate")}
              type="date"
              required
              min={earliest}
              max={today}
              defaultValue={values.workshopDate}
              onChange={(e) => setWorkshopDate(e.target.value)}
              className="w-full"
            />
            <FieldNote name="workshopDate" errors={errors} hint="The day the workshop took place." />
          </div>
          <div className="space-y-1">
            <label htmlFor="f-recordedDate" className={label}>Recorded date</label>
            <input
              {...field("recordedDate")}
              type="date"
              required
              min={workshopDate || earliest}
              max={today}
              defaultValue={values.recordedDate}
              className="w-full"
            />
            <FieldNote name="recordedDate" errors={errors} hint="On or after the workshop date, and not in the future." />
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-vl-muted">Numbers</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          {(
            [
              ["labsPlanned", "Labs planned", limits.labsPlanned],
              ["usageRecorded", "Usage recorded", limits.usageRecorded],
              ["participants", "Participants", limits.participants],
            ] as const
          ).map(([name, text, max]) => (
            <div key={name} className="space-y-1">
              <label htmlFor={`f-${name}`} className={label}>{text}</label>
              <input
                {...field(name)}
                type="number"
                inputMode="numeric"
                required
                min={0}
                max={max}
                step={1}
                defaultValue={values[name]}
                className="w-full"
              />
              <FieldNote name={name} errors={errors} hint="Whole number, 0 or more." />
            </div>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-vl-muted">Drive links (optional)</legend>
        {(
          [
            ["reportLink", "Report"],
            ["attendanceLink", "Attendance"],
            ["photosLink", "Event / group photographs"],
          ] as const
        ).map(([name, text]) => (
          <div key={name} className="space-y-1">
            <label htmlFor={`f-${name}`} className={label}>{text}</label>
            <input
              {...field(name)}
              type="url"
              pattern="https?://.+"
              placeholder="https://drive.google.com/…"
              maxLength={2000}
              defaultValue={values[name]}
              className="w-full"
            />
            <FieldNote name={name} errors={errors} hint="Paste the full sharing link, starting with https://" />
          </div>
        ))}
      </fieldset>
    </>
  );
}

/** Under each field: its error if there is one, otherwise its hint. */
function FieldNote({
  name,
  errors,
  hint,
}: {
  name: keyof WorkshopFormValues;
  errors: Partial<Record<keyof WorkshopFormValues, string>>;
  hint?: string;
}) {
  if (errors[name]) {
    return (
      <p id={`e-${name}`} className="text-sm font-semibold text-[var(--vl-error-text)]">
        {errors[name]}
      </p>
    );
  }
  return hint ? (
    <p id={`h-${name}`} className="text-xs text-vl-muted">
      {hint}
    </p>
  ) : null;
}
