"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser, userWithRole } from "@/server/auth";
import { readWorkshopForm, workshopInput, type WorkshopFormValues } from "@/server/workshop-input";
import { archiveWorkshop, createWorkshop, restoreWorkshop, updateWorkshop } from "@/server/workshops";

export type WorkshopFormState = {
  message: string;
  fieldErrors: Partial<Record<keyof WorkshopFormValues, string>>;
  values: WorkshopFormValues;
  formKey: number;
} | null;

const idPattern = /^\d+$/;

const DOCUMENT_FIELDS = [
  ["attendanceLink", "attendance"],
  ["photosLink", "photographs or screenshot"],
  ["letterLink", "head-of-college letter"],
  ["reportLink", "workshop report"],
] as const;

async function save(
  prev: WorkshopFormState,
  form: FormData,
  write: (input: ReturnType<typeof workshopInput.parse>, viewer: { id: string; role: "admin" | "coordinator"; instituteId: string | null }) => Promise<{ ok: true; id: string } | { ok: false; error: string }>,
): Promise<WorkshopFormState> {
  const formKey = (prev?.formKey ?? 0) + 1;
  const values = readWorkshopForm(form);
  const user = await currentUser();
  if (!user) return { message: "Your session has ended. Sign in again.", fieldErrors: {}, values, formKey };

  const parsed = workshopInput.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: Partial<Record<keyof WorkshopFormValues, string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof WorkshopFormValues;
      fieldErrors[key] ??= issue.message;
    }
    const n = Object.keys(fieldErrors).length;
    return { message: `Please fix ${n === 1 ? "the field" : `${n} fields`} marked below.`, fieldErrors, values, formKey };
  }

  // The Virtual Labs process requires all four documents when results are
  // recorded. Admins may save without them (e.g. correcting old records that
  // never had every document); coordinators may not.
  if (parsed.data.stage === "completed" && user.role !== "admin") {
    const missing: Partial<Record<keyof WorkshopFormValues, string>> = {};
    for (const [key, what] of DOCUMENT_FIELDS) {
      if (!parsed.data[key]) missing[key] = `Add the ${what} link. All four documents are needed to record results.`;
    }
    const n = Object.keys(missing).length;
    if (n) {
      return {
        message: `${n === 1 ? "One document is" : `${n} documents are`} missing. If they aren’t ready yet, keep the workshop planned and record its results later.`,
        fieldErrors: missing,
        values,
        formKey,
      };
    }
  }

  const result = await write(parsed.data, { id: user.id, role: user.role, instituteId: user.instituteId });
  if (!result.ok) return { message: result.error, fieldErrors: {}, values, formKey };

  revalidatePath("/workshops");
  redirect(`/workshops?saved=${result.id}`);
}

export async function createWorkshopAction(prev: WorkshopFormState, form: FormData) {
  return save(prev, form, (input, viewer) => createWorkshop(input, viewer));
}

export async function updateWorkshopAction(id: string, prev: WorkshopFormState, form: FormData) {
  if (!idPattern.test(id)) return { message: "Unknown workshop.", fieldErrors: {}, values: readWorkshopForm(form), formKey: 0 };
  return save(prev, form, (input, viewer) => updateWorkshop(id, input, viewer));
}

export async function archiveWorkshopAction(id: string): Promise<{ ok: false; message: string } | undefined> {
  const user = await currentUser();
  if (!user) return { ok: false, message: "Your session has ended. Sign in again." };
  if (!idPattern.test(id)) return { ok: false, message: "Unknown workshop." };
  const result = await archiveWorkshop(id, { id: user.id, role: user.role, instituteId: user.instituteId });
  if (!result.ok) return { ok: false, message: result.error };
  revalidatePath("/workshops");
  redirect(`/workshops?archivedId=${id}`);
}

export async function restoreWorkshopAction(id: string): Promise<{ ok: boolean; message: string }> {
  if (!(await userWithRole("admin"))) return { ok: false, message: "Only admins can restore workshops." };
  if (!idPattern.test(id)) return { ok: false, message: "Unknown workshop." };
  const result = await restoreWorkshop(id);
  if (!result.ok) return { ok: false, message: result.error };
  revalidatePath("/workshops");
  return { ok: true, message: "Restored." };
}
