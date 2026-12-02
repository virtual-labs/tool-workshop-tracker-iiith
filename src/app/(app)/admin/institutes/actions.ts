"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { userWithRole } from "@/server/auth";
import { archiveInstitute, createInstitute, restoreInstitute } from "@/server/institutes";

export type FormState = { ok: boolean; message: string } | null;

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

export async function addInstituteAction(_prev: FormState, form: FormData): Promise<FormState> {
  if (!(await userWithRole("admin"))) return NOT_ALLOWED;
  const parsed = nameSchema.safeParse(form.get("name") ?? "");
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const result = await createInstitute(parsed.data);
  if (!result.ok) return { ok: false, message: result.error };
  revalidatePath("/admin/institutes");
  return { ok: true, message: `Added “${parsed.data}”.` };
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
