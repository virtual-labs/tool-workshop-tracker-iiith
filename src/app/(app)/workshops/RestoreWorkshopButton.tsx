"use client";

import { useState, useTransition } from "react";
import { restoreWorkshopAction } from "./actions";

export function RestoreWorkshopButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        className="tertiary"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await restoreWorkshopAction(id);
            if (!r.ok) setError(r.message);
          })
        }
      >
        {pending ? "Restoring…" : "Restore"}
      </button>
      {error && <p role="alert" className="mt-1 text-xs text-[var(--vl-error-text)]">{error}</p>}
    </>
  );
}
