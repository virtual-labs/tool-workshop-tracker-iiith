"use client";

import { useState, useTransition } from "react";
import { saveFeedbackLinkAction } from "./actions";

export function FeedbackRowEditor({ id, name, ncid, link }: { id: string; name: string; ncid: number | null; link: string | null }) {
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <tr>
      <td className="text-left">{name}</td>
      <td>{ncid ?? "—"}</td>
      <td className="min-w-64">
        {editing ? (
          <form
            className="flex flex-col gap-2 sm:flex-row"
            action={(form) => {
              setMessage(null);
              start(async () => {
                const r = await saveFeedbackLinkAction(id, form);
                setMessage({ ok: r.ok, text: r.message });
                if (r.ok) setEditing(false);
              });
            }}
          >
            <input
              name="link"
              type="url"
              pattern="https?://.+"
              defaultValue={link ?? ""}
              placeholder="https://forms.gle/… (leave empty to remove)"
              aria-label={`Feedback form link for ${name}`}
              className="w-full"
            />
            {/* Tier 2: this page has no saffron action */}
            <button type="submit" className="secondary" disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </button>
          </form>
        ) : link ? (
          <a href={link} target="_blank" rel="noopener noreferrer" aria-label={`Feedback form for ${name}`}>
            Open
          </a>
        ) : (
          <span className="text-vl-muted">Not set</span>
        )}
        {message && (
          <p role={message.ok ? "status" : "alert"} className={`mt-1 text-xs ${message.ok ? "text-[var(--vl-success-text)]" : "text-[var(--vl-error-text)]"}`}>
            {message.text}
          </p>
        )}
      </td>
      <td>
        <button type="button" className="tertiary" onClick={() => setEditing((e) => !e)} disabled={pending}>
          {editing ? "Cancel" : link ? "Change" : "Add"}
        </button>
      </td>
    </tr>
  );
}
