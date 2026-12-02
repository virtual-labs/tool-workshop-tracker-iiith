"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { userWithRole } from "@/server/auth";
import { userAddedEmail, userRemovedEmail, type EmailOutcome } from "@/server/email";
import { listInstitutes } from "@/server/institutes";
import { createUser, removeUser, updateUser } from "@/server/users";

export interface UserFormValues {
  email: string;
  name: string;
  role: string;
  instituteId: string;
}

/**
 * React clears a form after every submit. `values` carries what was typed back
 * on errors so it can be shown again; `formKey` changes on every response so the
 * fields remount with those values (or empty, after a success).
 */
export type FormState = { ok: boolean; message: string; formKey?: number; values?: UserFormValues } | null;

const NOT_ALLOWED: FormState = { ok: false, message: "Only admins can manage users." };

const optionalText = z
  .string()
  .transform((s) => s.replace(/\s+/g, " ").trim())
  .pipe(z.string().max(200, "Keep the name under 200 characters."))
  .transform((s) => (s === "" ? null : s));

const fields = z
  .object({
    name: optionalText,
    role: z.enum(["admin", "coordinator"], { message: "Choose a role." }),
    instituteId: z
      .string()
      .transform((s) => (s === "" ? null : s))
      .pipe(z.string().regex(/^\d+$/).nullable()),
  })
  .refine((v) => v.role === "admin" || v.instituteId !== null, {
    message: "Choose the coordinator’s nodal centre.",
  });

const newUser = z
  .object({
    email: z
      .string()
      .transform((s) => s.trim().toLowerCase())
      .pipe(z.email("Enter a valid email address.")),
  })
  .and(fields);

const idSchema = z.string().regex(/^\d+$/);

function read(form: FormData) {
  return {
    email: String(form.get("email") ?? ""),
    name: String(form.get("name") ?? ""),
    role: String(form.get("userRole") ?? ""),
    instituteId: String(form.get("instituteId") ?? ""),
  };
}

function emailNote(outcome: EmailOutcome, what: string): string {
  if (outcome === "sent") return ` ${what} email sent.`;
  if (outcome === "failed") return ` The ${what.toLowerCase()} email couldn’t be sent; let them know directly.`;
  return ""; // email not configured yet
}

async function instituteName(id: string | null) {
  if (!id) return null;
  return (await listInstitutes(false)).find((i) => i.id === id)?.name ?? null;
}

export async function addUserAction(prev: FormState, form: FormData): Promise<FormState> {
  const formKey = (prev?.formKey ?? 0) + 1;
  const values = read(form);
  if (!(await userWithRole("admin"))) return { ...NOT_ALLOWED!, formKey, values };
  const parsed = newUser.safeParse(values);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message, formKey, values };
  const f = parsed.data;

  const result = await createUser({
    email: f.email,
    name: f.name,
    role: f.role,
    instituteId: f.instituteId,
  });
  if (!result.ok) return { ok: false, message: result.error, formKey, values };

  revalidatePath("/admin/users");
  revalidatePath("/admin/institutes");
  const sent = await userAddedEmail(f.email, f.role, await instituteName(f.instituteId));
  return { ok: true, message: `Added ${f.email}.${emailNote(sent, "Welcome")}`, formKey };
}

export async function updateUserAction(id: string, form: FormData): Promise<FormState> {
  const me = await userWithRole("admin");
  if (!me) return NOT_ALLOWED;
  if (!idSchema.safeParse(id).success) return { ok: false, message: "Unknown user." };
  const parsed = fields.safeParse(read(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const result = await updateUser(id, parsed.data, me.id);
  if (!result.ok) return { ok: false, message: result.error };
  revalidatePath("/admin/users");
  revalidatePath("/admin/institutes");
  return { ok: true, message: `Updated ${result.email}.` };
}

export async function removeUserAction(id: string): Promise<FormState> {
  const me = await userWithRole("admin");
  if (!me) return NOT_ALLOWED;
  if (!idSchema.safeParse(id).success) return { ok: false, message: "Unknown user." };

  const result = await removeUser(id, me.id);
  if (!result.ok) return { ok: false, message: result.error };
  revalidatePath("/admin/users");
  revalidatePath("/admin/institutes");
  const sent = await userRemovedEmail(result.email);
  return { ok: true, message: `Removed ${result.email}.${emailNote(sent, "Notification")}` };
}
