"use client";

import { useState, useTransition } from "react";
import { archiveWorkshopAction } from "./actions";

export function ArchiveWorkshopButton({ id, isAdmin }: { id: string; isAdmin: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <button
        type="button"
        className="tertiary"
        disabled={pending}
        onClick={() => {
          const note = isAdmin
            ? "It will be hidden from the list and totals. You can restore it from “Show archived”."
            : "It will be hidden from the list and totals. Only an admin can restore it.";
          if (!window.confirm(`Archive workshop ${id}? ${note}`)) return;
          setError(null);
          start(async () => {
            const r = await archiveWorkshopAction(id);
            if (r && !r.ok) setError(r.message);
          });
        }}
      >
        {pending ? "Archiving…" : "Archive this workshop"}
      </button>
      {error && <p role="alert" className="text-sm text-[var(--vl-error-text)]">{error}</p>}
    </div>
  );
}
