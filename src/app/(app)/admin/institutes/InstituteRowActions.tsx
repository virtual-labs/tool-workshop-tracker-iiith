"use client";

import { useState, useTransition } from "react";
import { archiveInstituteAction, restoreInstituteAction } from "./actions";

interface Props {
  id: string;
  name: string;
  archived: boolean;
}

/** Tier 3 in-table buttons. Errors show inline under the button. */
export function InstituteRowActions({ id, name, archived }: Props) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = () => {
    if (!archived && !window.confirm(`Archive “${name}”? It will be hidden from lists but can be restored.`)) {
      return;
    }
    setError(null);
    start(async () => {
      const result = archived ? await restoreInstituteAction(id) : await archiveInstituteAction(id);
      if (result && !result.ok) setError(result.message);
    });
  };

  return (
    <div className="space-y-1">
      <button type="button" className="tertiary" onClick={run} disabled={pending}>
        {pending ? "Working…" : archived ? "Restore" : "Archive"}
      </button>
      {error && (
        <p role="alert" className="max-w-xs text-left text-xs text-[var(--vl-error-text)]">
          {error}
        </p>
      )}
    </div>
  );
}
