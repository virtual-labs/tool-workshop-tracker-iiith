"use client";

import { useState, useTransition } from "react";
import { setTemplateArchivedAction } from "./actions";

export function TemplateArchiveButton({ id, name, archived }: { id: string; name: string; archived: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        className="tertiary"
        disabled={pending}
        onClick={() => {
          if (!archived && !window.confirm(`Archive “${name}”? It will be hidden but can be restored.`)) return;
          setError(null);
          start(async () => {
            const r = await setTemplateArchivedAction(id, !archived);
            if (!r.ok) setError(r.message);
          });
        }}
      >
        {pending ? "Working…" : archived ? "Restore" : "Archive"}
      </button>
      {error && <p role="alert" className="mt-1 text-xs text-[var(--vl-error-text)]">{error}</p>}
    </>
  );
}
