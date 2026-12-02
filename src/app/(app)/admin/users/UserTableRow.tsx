"use client";

import { useState, useTransition } from "react";
import { removeUserAction, updateUserAction } from "./actions";
import { UserFields, type InstituteOption } from "./UserFields";

export interface RowUser {
  id: string;
  email: string;
  name: string | null;
  role: "admin" | "coordinator";
  instituteId: string | null;
  instituteName: string | null;
  added: string;
  removed: string | null;
}

const roleLabel = { admin: "Admin", coordinator: "Nodal coordinator" } as const;

export function UserTableRow({
  user,
  isMe,
  institutes,
}: {
  user: RowUser;
  isMe: boolean;
  institutes: InstituteOption[];
}) {
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const remove = () => {
    if (!window.confirm(`Remove ${user.email}? They will no longer be able to sign in.`)) return;
    setMessage(null);
    start(async () => {
      const r = await removeUserAction(user.id);
      if (r && !r.ok) setMessage({ ok: false, text: r.message });
    });
  };

  const save = (form: FormData) => {
    setMessage(null);
    start(async () => {
      const r = await updateUserAction(user.id, form);
      if (r?.ok) setEditing(false);
      if (r) setMessage({ ok: r.ok, text: r.message });
    });
  };

  return (
    <>
      <tr className={user.removed ? "opacity-60" : undefined}>
        <td className="text-left">
          <div className="font-semibold">
            {user.name ?? "—"}
            {isMe && <span className="ml-2 rounded-full bg-vl-tertiary px-2 py-0.5 text-xs">You</span>}
            {user.removed && (
              <span className="ml-2 rounded-full bg-vl-tertiary px-2 py-0.5 text-xs">Removed {user.removed}</span>
            )}
          </div>
          <div className="text-xs text-vl-muted">{user.email}</div>
        </td>
        <td>{roleLabel[user.role]}</td>
        <td>{user.instituteName ?? "—"}</td>
        <td>{user.added}</td>
        <td>
          {!user.removed && (
            <div className="flex justify-center gap-2">
              <button type="button" className="tertiary" onClick={() => setEditing((e) => !e)} disabled={pending}>
                {editing ? "Cancel" : "Edit"}
              </button>
              {!isMe && (
                <button type="button" className="tertiary" onClick={remove} disabled={pending}>
                  {pending ? "Working…" : "Remove"}
                </button>
              )}
            </div>
          )}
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
            <form action={save} className="space-y-3 py-2">
              <p className="text-sm font-semibold">Edit {user.email}</p>
              <div className="grid gap-4 sm:grid-cols-3">
                <UserFields
                  institutes={institutes}
                  idPrefix={`edit-${user.id}`}
                  defaults={{ name: user.name, role: user.role, instituteId: user.instituteId }}
                />
              </div>
              {/* Tier 2: Add user is this screen's one saffron button */}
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
