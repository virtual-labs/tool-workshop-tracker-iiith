import "server-only";

/*
 * All outgoing email goes through sendEmail() (ADR 0006), so the provider can
 * be swapped (e.g. for Amazon SES on AWS) by changing this one file.
 *
 * Until RESEND_API_KEY and EMAIL_FROM are set, emails are skipped and logged:
 * user management keeps working, it just doesn't notify anyone yet.
 */

export type EmailOutcome = "sent" | "skipped" | "failed";

interface Message {
  to: string;
  subject: string;
  text: string;
}

export async function sendEmail(msg: Message): Promise<EmailOutcome> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) {
    console.info(`[email] skipped (not configured): "${msg.subject}" to ${msg.to}`);
    return "skipped";
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [msg.to], subject: msg.subject, text: msg.text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(`[email] Resend returned ${res.status}: ${await res.text()}`);
      return "failed";
    }
    return "sent";
  } catch (err) {
    console.error("[email] sending failed:", err);
    return "failed";
  }
}

const roleName = { admin: "an admin", coordinator: "a nodal coordinator" } as const;

function appLink(): string {
  const url = process.env.NEXTAUTH_URL;
  return url ? `\n\nSign in here: ${url}\n` : "\n";
}

export function userAddedEmail(to: string, role: "admin" | "coordinator", institute: string | null) {
  const where = institute ? ` for ${institute}` : "";
  return sendEmail({
    to,
    subject: "You now have access to Virtual Labs Workshop Tracker",
    text:
      `Hello,\n\nYou have been added to the Virtual Labs Workshop Tracker as ${roleName[role]}${where}.` +
      ` Sign in with the Google account for this email address (${to}).` +
      appLink() +
      `\nIf you weren’t expecting this, you can ignore this email.\n\nVirtual Labs, IIIT Hyderabad`,
  });
}

export function userRemovedEmail(to: string) {
  return sendEmail({
    to,
    subject: "Your Virtual Labs Workshop Tracker access has been removed",
    text:
      `Hello,\n\nYour access to the Virtual Labs Workshop Tracker (${to}) has been removed by an admin.` +
      ` If you think this is a mistake, please contact the Virtual Labs team.\n\nVirtual Labs, IIIT Hyderabad`,
  });
}
