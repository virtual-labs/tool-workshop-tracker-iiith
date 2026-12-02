"use client";

import { useActionState, useEffect, useRef } from "react";
import { addInstituteAction, type FormState } from "./actions";

export function AddInstituteForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(addInstituteAction, null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  return (
    <form ref={form} action={action} className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="block flex-1 space-y-1">
          <span className="text-sm font-semibold">Institute name</span>
          <input
            name="name"
            required
            maxLength={200}
            placeholder="e.g. NIT Silchar"
            className="w-full"
            aria-describedby="institute-form-status"
          />
        </label>
        {/* Tier 1: the single primary action on this screen */}
        <button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add institute"}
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
