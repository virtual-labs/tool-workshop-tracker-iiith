"use client";

import { useActionState } from "react";
import { addInstituteAction, type FormState } from "./actions";

export function AddInstituteForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(addInstituteAction, null);
  const v = state?.ok ? undefined : state?.values; // refill only after an error

  return (
    <form action={action} className="space-y-3">
      <div key={state?.formKey ?? 0} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="block flex-1 space-y-1">
          <span className="text-sm font-semibold">Nodal centre name</span>
          <input name="name" required maxLength={200} defaultValue={v?.name} placeholder="e.g. Anurag University" className="w-full" />
        </label>
        <label className="block space-y-1 sm:w-36">
          <span className="text-sm font-semibold">NCID</span>
          <input name="ncid" required inputMode="numeric" pattern="\d{1,9}" defaultValue={v?.ncid} placeholder="e.g. 181" className="w-full" />
        </label>
        {/* Tier 1: the single primary action on this screen */}
        <button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add nodal centre"}
        </button>
      </div>
      <div id="institute-form-status" aria-live="polite">
        {state && (
          <p className={state.ok ? "success" : ""} id={state.ok ? undefined : "error"} role={state.ok ? "status" : "alert"}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
