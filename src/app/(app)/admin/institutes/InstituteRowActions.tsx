"use client";

import { useState, useTransition } from "react";
import { archiveInstituteAction, restoreInstituteAction, updateInstituteAction } from "./actions";

export interface CentreRow {
  id: string;
  name: string;
  ncid: number | null;
  activeUsers: number;
  added: string;
  archived: boolean;
}

/** One table row, with Tier 3 in-table buttons and an inline edit form. */
export function InstituteRow({ centre }: { centre: CentreRow }) {
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const archiveOrRestore = () => {
    if (!centre.archived && !window.confirm(`Archive “${centre.name}”? It will be hidden from lists but can be restored.`)) {
      return;
    }
    setMessage(null);
    start(async () => {
      const r = centre.archived ? await restoreInstituteAction(centre.id) : await archiveInstituteAction(centre.id);
      if (r && !r.ok) setMessage({ ok: false, text: r.message });
    });
  };

  const save = (form: FormData) => {
    setMessage(null);
    start(async () => {
      const r = await updateInstituteAction(centre.id, form);
      if (r?.ok) setEditing(false);
      if (r) setMessage({ ok: r.ok, text: r.message });
    });
  };

  return (
    <>
      <tr className={centre.archived ? "opacity-60" : undefined}>
        <td className="text-left">
          {centre.name}
          {centre.archived && <span className="ml-2 rounded-full bg-vl-tertiary px-2 py-0.5 text-xs font-semibold">Archived</span>}
        </td>
        <td>{centre.ncid ?? <span className="text-xs font-semibold text-[var(--vl-error-text)]">Missing</span>}</td>
        <td>{centre.activeUsers}</td>
        <td>{centre.added}</td>
        <td>
          <div className="flex justify-center gap-2">
            {!centre.archived && (
              <button type="button" className="tertiary" onClick={() => setEditing((e) => !e)} disabled={pending}>
                {editing ? "Cancel" : "Edit"}
              </button>
            )}
            <button type="button" className="tertiary" onClick={archiveOrRestore} disabled={pending}>
              {pending ? "Working…" : centre.archived ? "Restore" : "Archive"}
            </button>
          </div>
          {message && (
            <p
              role={message.ok ? "status" : "alert"}
              className={`mt-1 max-w-xs text-xs ${message.ok ? "text-[var(--vl-success-text)]" : "text-[var(--vl-error-text)]"}`}
            >
              {message.text}
            </p>
          )}
        </td>
      </tr>
      {editing && (
        <tr>
          <td colSpan={5} className="bg-vl-page text-left">
            <form action={save} className="flex flex-col gap-3 py-2 sm:flex-row sm:items-end">
              <label className="block flex-1 space-y-1">
                <span className="text-sm font-semibold">Name</span>
                <input name="name" required maxLength={200} defaultValue={centre.name} className="w-full" />
              </label>
              <label className="block space-y-1 sm:w-36">
                <span className="text-sm font-semibold">NCID</span>
                <input name="ncid" required inputMode="numeric" pattern="\d{1,9}" defaultValue={centre.ncid ?? ""} className="w-full" />
              </label>
              {/* Tier 2: "Add nodal centre" is this screen's one saffron button */}
              <button type="submit" className="secondary" disabled={pending}>
                {pending ? "Saving…" : "Save changes"}
              </button>
            </form>
          </td>
        </tr>
      )}
    </>
  );
}
