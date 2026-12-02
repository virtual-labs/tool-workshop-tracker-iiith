"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { currentUser, userWithRole } from "@/server/auth";
import { webLink } from "@/server/links";
import { createTemplate, setTemplateArchived } from "@/server/templates";

export type FormState = {
  ok: boolean;
  message: string;
  formKey: number;
  values?: { name: string; link: string };
} | null;

const input = z.object({
  name: z
    .string()
    .transform((s) => s.replace(/\s+/g, " ").trim())
    .pipe(z.string().min(2, "Enter the template’s name.").max(200, "Keep the name under 200 characters.")),
  link: webLink("template link"),
});

/** Admins and coordinators can add templates (as in the old tool). */
export async function addTemplateAction(prev: FormState, form: FormData): Promise<FormState> {
  const formKey = (prev?.formKey ?? 0) + 1;
  const values = { name: String(form.get("name") ?? ""), link: String(form.get("link") ?? "") };
  const user = await currentUser();
  if (!user) return { ok: false, message: "Your session has ended. Sign in again.", formKey, values };
  const parsed = input.safeParse(values);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message, formKey, values };
  await createTemplate(parsed.data.name, parsed.data.link, user.id);
  revalidatePath("/templates");
  return { ok: true, message: `Added “${parsed.data.name}”.`, formKey };
}

/** Archiving and restoring templates: admins only. */
export async function setTemplateArchivedAction(id: string, archived: boolean) {
  if (!(await userWithRole("admin"))) return { ok: false, message: "Only admins can archive templates." };
  if (!/^\d+$/.test(id)) return { ok: false, message: "Unknown template." };
  const done = await setTemplateArchived(id, archived);
  revalidatePath("/templates");
  return done ? { ok: true, message: archived ? "Archived." : "Restored." } : { ok: false, message: "Already done." };
}
