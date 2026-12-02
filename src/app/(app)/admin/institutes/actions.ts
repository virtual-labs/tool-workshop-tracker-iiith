"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { userWithRole } from "@/server/auth";
import { archiveInstitute, createInstitute, restoreInstitute } from "@/server/institutes";

/** See users/actions.ts: `values` refills the form after an error. */
export type FormState = { ok: boolean; message: string; formKey?: number; values?: { name: string } } | null;

const nameSchema = z
  .string()
  .transform((s) => s.replace(/\s+/g, " ").trim())
  .pipe(
    z
      .string()
      .min(2, "Enter the institute’s name.")
      .max(200, "Keep the name under 200 characters."),
  );

const idSchema = z.string().regex(/^\d+$/);

const NOT_ALLOWED: FormState = { ok: false, message: "Only admins can manage institutes." };

export async function addInstituteAction(prev: FormState, form: FormData): Promise<FormState> {
  const formKey = (prev?.formKey ?? 0) + 1;
  const values = { name: String(form.get("name") ?? "") };
  if (!(await userWithRole("admin"))) return { ...NOT_ALLOWED!, formKey, values };
  const parsed = nameSchema.safeParse(values.name);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message, formKey, values };

  const result = await createInstitute(parsed.data);
  if (!result.ok) return { ok: false, message: result.error, formKey, values };
  revalidatePath("/admin/institutes");
  return { ok: true, message: `Added “${parsed.data}”.`, formKey };
}

export async function archiveInstituteAction(id: string): Promise<FormState> {
  if (!(await userWithRole("admin"))) return NOT_ALLOWED;
  if (!idSchema.safeParse(id).success) return { ok: false, message: "Unknown institute." };
  const result = await archiveInstitute(id);
  if (!result.ok) return { ok: false, message: result.error };
  revalidatePath("/admin/institutes");
  return { ok: true, message: "Institute archived." };
}

export async function restoreInstituteAction(id: string): Promise<FormState> {
  if (!(await userWithRole("admin"))) return NOT_ALLOWED;
  if (!idSchema.safeParse(id).success) return { ok: false, message: "Unknown institute." };
  const result = await restoreInstitute(id);
  if (!result.ok) return { ok: false, message: result.error };
  revalidatePath("/admin/institutes");
  return { ok: true, message: "Institute restored." };
}
