"use client";

import Link from "next/link";
import { useActionState } from "react";
import { addUserAction, type FormState } from "./actions";
import { UserFields, type InstituteOption } from "./UserFields";

export function AddUserForm({ institutes }: { institutes: InstituteOption[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addUserAction, null);
  const fieldsKey = state?.formKey ?? 0;
  const v = state?.ok ? undefined : state?.values; // refill only after an error

  return (
    <form action={action} className="space-y-4">
      <div key={fieldsKey} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block space-y-1">
          <span className="text-sm font-semibold">Google account email</span>
          <input name="email" type="email" required autoComplete="off" defaultValue={v?.email} className="w-full" />
        </label>
        <UserFields
          institutes={institutes}
          idPrefix="new"
          defaults={
            v
              ? {
                  name: v.name,
                  role: v.role === "admin" ? "admin" : "coordinator",
                  instituteId: v.instituteId || null,
                }
              : undefined
          }
        />
      </div>
      {institutes.length === 0 && (
        <p className="muted text-sm">
          Coordinators need a nodal centre. <Link href="/admin/institutes">Add nodal centres first</Link>.
        </p>
      )}
      <div className="flex flex-wrap items-center gap-4">
        {/* Tier 1: the single primary action on this screen */}
        <button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add user"}
        </button>
        <div aria-live="polite" className="flex-1">
          {state && (
            <p className={state.ok ? "success" : ""} id={state.ok ? undefined : "error"} role={state.ok ? "status" : "alert"}>
              {state.message}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
