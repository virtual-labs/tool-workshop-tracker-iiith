"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { userWithRole } from "@/server/auth";
import { archiveInstitute, createInstitute, restoreInstitute, updateInstitute } from "@/server/institutes";

/** See users/actions.ts: `values` refills the form after an error. */
export type FormState = {
  ok: boolean;
  message: string;
  formKey?: number;
  values?: { name: string; ncid: string };
} | null;

const centre = z.object({
  name: z
    .string()
    .transform((s) => s.replace(/\s+/g, " ").trim())
    .pipe(
      z.string().min(2, "Enter the nodal centre’s name.").max(200, "Keep the name under 200 characters."),
    ),
  ncid: z
    .string()
    .trim()
    .regex(/^\d{1,9}$/, "NCID must be a whole number, e.g. 886.")
    .transform(Number)
    .pipe(z.number().int().positive("NCID must be greater than 0.")),
});

const idSchema = z.string().regex(/^\d+$/);
const NOT_ALLOWED = { ok: false, message: "Only admins can manage nodal centres." } as const;

const read = (form: FormData) => ({
  name: String(form.get("name") ?? ""),
  ncid: String(form.get("ncid") ?? ""),
});

function revalidate() {
  revalidatePath("/admin/institutes");
  revalidatePath("/admin/users");
  revalidatePath("/workshops");
}

export async function addInstituteAction(prev: FormState, form: FormData): Promise<FormState> {
  const formKey = (prev?.formKey ?? 0) + 1;
  const values = read(form);
  if (!(await userWithRole("admin"))) return { ...NOT_ALLOWED, formKey, values };
  const parsed = centre.safeParse(values);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message, formKey, values };

  const result = await createInstitute(parsed.data.name, parsed.data.ncid);
  if (!result.ok) return { ok: false, message: result.error, formKey, values };
  revalidate();
  return { ok: true, message: `Added “${parsed.data.name}” (NCID ${parsed.data.ncid}).`, formKey };
}

export async function updateInstituteAction(id: string, form: FormData): Promise<FormState> {
  if (!(await userWithRole("admin"))) return NOT_ALLOWED;
  if (!idSchema.safeParse(id).success) return { ok: false, message: "Unknown nodal centre." };
  const parsed = centre.safeParse(read(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const result = await updateInstitute(id, parsed.data.name, parsed.data.ncid);
  if (!result.ok) return { ok: false, message: result.error };
  revalidate();
  return { ok: true, message: "Saved." };
}

export async function archiveInstituteAction(id: string): Promise<FormState> {
  if (!(await userWithRole("admin"))) return NOT_ALLOWED;
  if (!idSchema.safeParse(id).success) return { ok: false, message: "Unknown nodal centre." };
  const result = await archiveInstitute(id);
  if (!result.ok) return { ok: false, message: result.error };
  revalidate();
  return { ok: true, message: "Nodal centre archived." };
}

export async function restoreInstituteAction(id: string): Promise<FormState> {
  if (!(await userWithRole("admin"))) return NOT_ALLOWED;
  if (!idSchema.safeParse(id).success) return { ok: false, message: "Unknown nodal centre." };
  const result = await restoreInstitute(id);
  if (!result.ok) return { ok: false, message: result.error };
  revalidate();
  return { ok: true, message: "Nodal centre restored." };
}
