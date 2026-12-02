"use server";

import { revalidatePath } from "next/cache";
import { userWithRole } from "@/server/auth";
import { setFeedbackLink } from "@/server/institutes";
import { webLink } from "@/server/links";

/** Admins only. An empty link removes it. */
export async function saveFeedbackLinkAction(id: string, form: FormData) {
  if (!(await userWithRole("admin"))) return { ok: false, message: "Only admins can change feedback links." };
  if (!/^\d+$/.test(id)) return { ok: false, message: "Unknown nodal centre." };
  const raw = String(form.get("link") ?? "").trim();
  let link: string | null = null;
  if (raw !== "") {
    const parsed = webLink("feedback form link").safeParse(raw);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
    link = parsed.data;
  }
  const done = await setFeedbackLink(id, link);
  revalidatePath("/feedback");
  return done ? { ok: true, message: link ? "Saved." : "Link removed." } : { ok: false, message: "That nodal centre no longer exists." };
}
