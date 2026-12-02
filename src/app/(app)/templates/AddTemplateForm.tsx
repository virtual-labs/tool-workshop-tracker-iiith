"use client";

import { useActionState } from "react";
import { addTemplateAction, type FormState } from "./actions";

export function AddTemplateForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(addTemplateAction, null);
  const v = state?.ok ? undefined : state?.values;
  return (
    <form action={action} className="space-y-3">
      <div key={state?.formKey ?? 0} className="grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
        <label className="block space-y-1">
          <span className="text-sm font-semibold">Name</span>
          <input name="name" required maxLength={200} defaultValue={v?.name} placeholder="e.g. Attendance Sheet" className="w-full" />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-semibold">Link</span>
          <input name="link" type="url" required pattern="https?://.+" maxLength={2000} defaultValue={v?.link} placeholder="https://docs.google.com/…" className="w-full" />
        </label>
        {/* Tier 1: the one primary action on this screen */}
        <button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add template"}
        </button>
      </div>
      <div aria-live="polite">
        {state && (
          <p className={state.ok ? "success" : ""} id={state.ok ? undefined : "error"} role={state.ok ? "status" : "alert"}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
