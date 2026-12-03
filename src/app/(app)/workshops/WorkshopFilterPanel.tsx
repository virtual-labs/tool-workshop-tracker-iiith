import Link from "next/link";
import { currentUser } from "@/server/auth";
import { listInstitutes } from "@/server/institutes";
import { FilterForm } from "./FilterForm";
import { isFiltered, parseFilters, type RawParams } from "./params";

/** The filter form, laid out for the narrow sidebar. Rendered twice: open on desktop, folded on phones. */
export async function WorkshopFilterPanel({ raw }: { raw: RawParams }) {
  const user = await currentUser();
  if (!user) return null;
  const isAdmin = user.role === "admin";
  const f = parseFilters(raw);
  const centres = isAdmin ? await listInstitutes(false) : [];
  const filtered = isFiltered(f);

  const form = (
    <FilterForm className="space-y-5">
      <div className="space-y-1">
        <label className="block text-sm font-semibold">
          Status
          <select name="status" defaultValue={f.status ?? ""} className="mt-1 w-full">
            <option value="">All</option>
            <option value="scheduled">Scheduled</option>
            <option value="due">Results due</option>
            <option value="completed">Completed</option>
          </select>
        </label>
      </div>
      <div className="space-y-1">
        <label className="block text-sm font-semibold">
          Mode
          <select name="mode" defaultValue={f.mode ?? ""} className="mt-1 w-full">
            <option value="">Online and onsite</option>
            <option value="online">Online only</option>
            <option value="onsite">Onsite only</option>
          </select>
        </label>
      </div>
      {isAdmin && (
        <div className="space-y-1">
          <label className="block text-sm font-semibold">
            Nodal centre
            <select name="centre" defaultValue={f.centre ?? ""} className="mt-1 w-full">
              <option value="">All nodal centres</option>
              {centres.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.ncid ? ` (${c.ncid})` : ""}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      <div className="space-y-1">
        <label className="block text-sm font-semibold">
          Search
          <input
            type="search"
            name="q"
            defaultValue={f.q ?? ""}
            maxLength={100}
            placeholder={isAdmin ? "Centre, NCID or email" : "Email"}
            className="mt-1 w-full"
          />
        </label>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Date</legend>
        <select name="dateField" defaultValue={f.dateField} aria-label="Which date" className="w-full">
          <option value="workshop">Workshop date</option>
          <option value="recorded">Recorded date</option>
        </select>
        <label className="block text-xs text-vl-muted">
          From
          <input type="date" name="from" defaultValue={f.from ?? ""} className="mt-1 w-full" />
        </label>
        <label className="block text-xs text-vl-muted">
          To
          <input type="date" name="to" defaultValue={f.to ?? ""} className="mt-1 w-full" />
        </label>
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">Number</legend>
        <select name="numField" defaultValue={f.numField} aria-label="Which number" className="w-full">
          <option value="participants">Participants</option>
          <option value="usage">Usage recorded</option>
          <option value="labs">Labs planned</option>
        </select>
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-xs text-vl-muted">
            At least
            <input type="number" name="min" min={0} defaultValue={f.min ?? ""} className="mt-1 w-full" />
          </label>
          <label className="block text-xs text-vl-muted">
            At most
            <input type="number" name="max" min={0} defaultValue={f.max ?? ""} className="mt-1 w-full" />
          </label>
        </div>
      </fieldset>
      {f.showArchived && <input type="hidden" name="archived" value="1" />}
      {f.sort !== "workshop" && <input type="hidden" name="sort" value={f.sort} />}
      {f.dir !== "desc" && <input type="hidden" name="dir" value={f.dir} />}
      <div className="flex items-center gap-3">
        {/* Tier 2: "Add workshop" is this screen's one saffron button */}
        <button type="submit" className="secondary">
          Apply filters
        </button>
        {filtered && <Link href="/workshops" className="text-sm">Clear all</Link>}
      </div>
    </FilterForm>
  );

  return (
    <div className="border-t border-vl-border px-3 py-4">
      <div className="hidden md:block">
        <p className="mb-3 px-1 text-[11px] font-bold uppercase tracking-wider text-vl-muted">Filters</p>
        {form}
      </div>
      <details className="md:hidden" open={filtered || undefined}>
        <summary className="cursor-pointer text-sm font-semibold">
          Filters{filtered ? " (on)" : ""}
        </summary>
        <div className="mt-3">{form}</div>
      </details>
    </div>
  );
}
