import type { WorkshopFilters } from "@/server/workshops";
import { FilterForm } from "./FilterForm";

/**
 * Nodal centre and search, in the Totals section next to the status cards.
 * Carries every other active filter along as hidden fields, so searching
 * doesn't reset the sidebar filters. The centre list is admins only.
 */
export function TotalsSearch({
  f,
  centres,
}: {
  f: WorkshopFilters;
  centres: { id: string; label: string }[] | null;
}) {
  const keep: [string, string | number | null][] = [
    ["status", f.status],
    ["mode", f.mode],
    ["dateField", f.dateField === "workshop" ? null : f.dateField],
    ["from", f.from],
    ["to", f.to],
    ["numField", f.numField === "participants" ? null : f.numField],
    ["min", f.min],
    ["max", f.max],
    ["archived", f.showArchived ? "1" : null],
    ["sort", f.sort === "workshop" ? null : f.sort],
    ["dir", f.dir === "desc" ? null : f.dir],
  ];
  return (
    <FilterForm key={JSON.stringify(f)} className="totals-search flex flex-wrap items-end gap-2">
      {keep.map(([k, v]) => (v === null ? null : <input key={k} type="hidden" name={k} value={String(v)} />))}
      {centres && (
        <label className="block text-xs font-semibold text-vl-muted">
          Nodal centre
          <select name="centre" defaultValue={f.centre ?? ""} data-autosubmit className="mt-1 block w-64 max-w-full">
            <option value="">All nodal centres</option>
            {centres.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="block text-xs font-semibold text-vl-muted">
        Search
        <input
          type="search"
          name="q"
          defaultValue={f.q ?? ""}
          maxLength={100}
          placeholder={centres ? "Workshop ID, NCID, centre, date or email" : "Workshop ID, date or email"}
          title="Examples: Workshop-P191 or 191 · 886 (NCID) · Lakireddy · 20-11-2026 · Nov 2026 · an email"
          className="mt-1 block w-72 max-w-full"
        />
      </label>
      {/* Tier 2: "Add workshop" is this screen's one saffron button */}
      <button type="submit" className="secondary">
        Search
      </button>
    </FilterForm>
  );
}
