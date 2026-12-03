"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import type { Stage, WorkshopFormValues } from "@/server/workshop-input";
import type { WorkshopFormState } from "./actions";

type Action = (prev: WorkshopFormState, form: FormData) => Promise<WorkshopFormState>;

/**
 * new:       adding; asks whether it has already taken place
 * planned:   editing a plan; may stay planned or have its results recorded
 * completed: editing a completed workshop; results stay recorded
 */
export type StageChoice = "new" | "planned" | "completed";

interface Props {
  action: Action;
  initial: WorkshopFormValues;
  stageChoice: StageChoice;
  /** Admins choose; coordinators get their own centre, shown read-only. */
  centres: { id: string; label: string }[] | null;
  fixedCentre: { id: string; label: string } | null;
  today: string;
  latestPlanDate: string;
  earliest: string;
  /** Already formatted; shown read-only. */
  recordedDate: string;
  /** Coordinators must link all four documents to record results; admins may leave gaps (old records). */
  documentsRequired: boolean;
  limits: { labsPlanned: number; usageRecorded: number; participants: number };
}

export function WorkshopForm(props: Props) {
  const [state, action, pending] = useActionState<WorkshopFormState, FormData>(props.action, null);
  const values = state?.values ?? props.initial;
  return (
    <form action={action} className="space-y-5">
      {state?.message && (
        <p id="error" role="alert">
          {state.message}
        </p>
      )}
      {/* Remount with the submitted values after each response (React clears forms on submit). */}
      <Fields key={state?.formKey ?? 0} {...props} values={values} errors={state?.fieldErrors ?? {}} pending={pending} />
    </form>
  );
}

type Errors = Partial<Record<keyof WorkshopFormValues, string>>;

function Fields(props: Props & { values: WorkshopFormValues; errors: Errors; pending: boolean }) {
  const { values, errors, centres, fixedCentre, today, latestPlanDate, earliest, limits, stageChoice, pending, documentsRequired } = props;
  const [stage, setStage] = useState<Stage | "">(
    stageChoice === "completed" ? "completed" : (values.stage as Stage | ""),
  );
  const [mode, setMode] = useState(values.mode);
  const docs = DOCUMENTS[mode === "online" || mode === "onsite" ? mode : "unknown"];
  const recording = stage === "completed";

  const field = (name: keyof WorkshopFormValues) => ({
    name,
    id: `f-${name}`,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `e-${name}` : `h-${name}`,
  });
  const label = "block text-sm font-semibold";
  const submitLabel =
    stageChoice === "completed" ? "Save changes"
      : stage === "planned" ? "Save plan"
        : stage === "completed" ? (stageChoice === "new" ? "Add workshop" : "Save results")
          : "Save";

  return (
    <>
      {stageChoice === "completed" ? (
        <input type="hidden" name="stage" value="completed" />
      ) : (
        <fieldset className="space-y-2" aria-describedby={errors.stage ? "e-stage" : undefined}>
          <legend className={label}>
            {stageChoice === "new" ? "Has this workshop already taken place?" : "Has this workshop taken place?"}
          </legend>
          <div className="flex flex-wrap gap-3">
            {(
              stageChoice === "new"
                ? [
                    ["completed", "Yes, record its results", "Participants, usage and documents"],
                    ["planned", "No, plan it", "Date, centre and labs now; results later"],
                  ]
                : [
                    ["planned", "Not yet, keep it planned", "Change the plan’s details"],
                    ["completed", "Yes, record its results", "Participants, usage and documents"],
                  ]
            ).map(([value, text, sub]) => (
              <Choice
                key={value}
                name="stage"
                value={value}
                checked={stage === value}
                onChange={() => setStage(value as Stage)}
                text={text}
                sub={sub}
              />
            ))}
          </div>
          <FieldNote name="stage" errors={errors} />
        </fieldset>
      )}

      <fieldset className="space-y-4">
        <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-vl-muted">Where and when</legend>
        <div className="space-y-1">
          <label htmlFor="f-instituteId" className={label}>Nodal centre</label>
          {fixedCentre ? (
            <>
              <input type="hidden" name="instituteId" value={fixedCentre.id} />
              <p id="f-instituteId" className="rounded-md border border-vl-border bg-vl-page px-3 py-2">{fixedCentre.label}</p>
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

        <fieldset className="space-y-1" aria-describedby={errors.mode ? "e-mode" : "h-mode"}>
          <legend className={label}>Mode</legend>
          <div className="flex flex-wrap gap-3">
            {(
              [
                ["online", "Online", "Zoom, Webex, Google Meet…"],
                ["onsite", "Onsite", "At the college, in a lab"],
              ] as const
            ).map(([value, text, sub]) => (
              <Choice
                key={value}
                name="mode"
                value={value}
                checked={mode === value}
                onChange={() => setMode(value)}
                text={text}
                sub={sub}
                required
              />
            ))}
          </div>
          <FieldNote name="mode" errors={errors} hint="The documents to collect differ for online and onsite workshops." />
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1">
            <label htmlFor="f-workshopDate" className={label}>Workshop date</label>
            <input
              {...field("workshopDate")}
              type="date"
              required
              min={earliest}
              max={recording ? today : latestPlanDate}
              defaultValue={values.workshopDate}
              className="w-full"
            />
            <FieldNote
              name="workshopDate"
              errors={errors}
              hint={recording ? "The day it took place." : stage === "planned" ? "The planned day (up to two years ahead)." : "The day it takes, or took, place."}
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="f-labsPlanned" className={label}>
              Labs planned{recording ? "" : " (optional)"}
            </label>
            <input
              {...field("labsPlanned")}
              type="number"
              inputMode="numeric"
              required={recording}
              min={0}
              max={limits.labsPlanned}
              step={1}
              defaultValue={values.labsPlanned}
              className="w-full"
            />
            <FieldNote
              name="labsPlanned"
              errors={errors}
              hint={recording ? "Whole number, 0 or more." : "Add it now if it’s known, or when recording results."}
            />
          </div>
          <div className="space-y-1">
            <p className={label}>Recorded date</p>
            <p className="rounded-md border border-vl-border bg-vl-page px-3 py-2">
              {recording ? props.recordedDate : "When results are recorded"}
            </p>
            <p className="text-xs text-vl-muted">Filled in automatically.</p>
          </div>
        </div>
      </fieldset>

      {recording && (
        <>
          <fieldset className="space-y-4">
            <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-vl-muted">Results</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  ["usageRecorded", "Usage recorded", limits.usageRecorded, "Each load of both the content and the simulation of one experiment."],
                  ["participants", "Participants", limits.participants, "Everyone who took part."],
                ] as const
              ).map(([name, text, max, hint]) => (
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
                  <FieldNote name={name} errors={errors} hint={hint} />
                </div>
              ))}
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="mb-2 text-xs font-bold uppercase tracking-wider text-vl-muted">
              {documentsRequired
                ? "Documents: Google Drive links (all four required)"
                : "Documents: Google Drive links (admins may leave gaps for old records)"}
            </legend>
            {(["attendanceLink", "photosLink", "letterLink", "reportLink"] as const).map((name) => (
              <div key={name} className="space-y-1">
                <label htmlFor={`f-${name}`} className={label}>{docs[name][0]}</label>
                <input
                  {...field(name)}
                  type="url"
                  required={documentsRequired}
                  pattern="https?://.+"
                  placeholder="https://drive.google.com/…"
                  maxLength={2000}
                  defaultValue={values[name]}
                  className="w-full"
                />
                <FieldNote name={name} errors={errors} hint={docs[name][1]} />
              </div>
            ))}
          </fieldset>
        </>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t border-vl-border pt-4">
        {/* Tier 1: the one primary action on this screen */}
        <button type="submit" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </button>
        <Link
          href="/workshops"
          className="rounded-md border border-[var(--vl-tertiary-border)] bg-vl-tertiary px-4 py-2 text-sm font-semibold text-vl-text no-underline"
        >
          Cancel
        </Link>
      </div>
    </>
  );
}

/** A large clickable radio option. */
function Choice(p: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  text: string;
  sub: string;
  required?: boolean;
}) {
  return (
    <label
      className={
        "flex cursor-pointer items-start gap-2 rounded-md border px-4 py-2 " +
        (p.checked ? "border-vl-primary bg-vl-primary-subtle" : "border-vl-border bg-vl-surface")
      }
    >
      <input
        type="radio"
        name={p.name}
        value={p.value}
        required={p.required ?? true}
        defaultChecked={p.checked}
        onChange={p.onChange}
        className="mt-1 w-auto"
      />
      <span>
        <span className="block font-semibold">{p.text}</span>
        <span className="block text-xs text-vl-muted">{p.sub}</span>
      </span>
    </label>
  );
}

/** Under each field: its error if there is one, otherwise its hint. */
function FieldNote({ name, errors, hint }: { name: keyof WorkshopFormValues; errors: Errors; hint?: string }) {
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

/** Document labels and hints for each mode (from the Virtual Labs workshop requirements). */
const DOCUMENTS = {
  online: {
    attendanceLink: ["Attendance export", "The attendance report from the meeting tool (Zoom, Webex, Google Meet…)."],
    photosLink: ["Screenshot of participants", "A screenshot of the participants taken in the meeting tool."],
    letterLink: ["Letter from the head of the college", "Confirms the workshop, the number of participants and the date."],
    reportLink: ["Workshop report", "The completed workshop report template."],
  },
  onsite: {
    attendanceLink: ["Signed attendance sheets", "Attendance sheets signed by each participant."],
    photosLink: ["Photographs of each session", "Photographs from every workshop session."],
    letterLink: ["Letter from the head of the college", "Confirms the workshop, the number of participants and the date."],
    reportLink: ["Workshop report", "The completed workshop report template."],
  },
  unknown: {
    attendanceLink: ["Attendance", "Choose the mode above to see exactly what to upload."],
    photosLink: ["Photographs / screenshot", "Choose the mode above to see exactly what to upload."],
    letterLink: ["Letter from the head of the college", "Confirms the workshop, the number of participants and the date."],
    reportLink: ["Workshop report", "The completed workshop report template."],
  },
} as const;
