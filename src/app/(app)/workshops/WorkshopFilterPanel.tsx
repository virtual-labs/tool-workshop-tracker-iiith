import Link from "next/link";
import { currentUser } from "@/server/auth";
import { listInstitutes } from "@/server/institutes";
import { FilterForm } from "./FilterForm";
import { isFiltered, parseFilters, type RawParams } from "./params";

/*
 * The filters in the left sidebar. Deliberately quieter than the navigation
 * above it: small uppercase group headings, thin dividers, compact controls.
 * Status, mode and nodal centre apply as soon as they're chosen; search,
 * dates and numbers wait for "Apply".
 */

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-t border-vl-border px-4 py-3">
      <legend className="sr-only">{title}</legend>
      <p aria-hidden="true" className="mb-2 text-[11px] font-bold uppercase tracking-wider text-vl-muted">
        {title}
      </p>
      <div className="space-y-1.5">{children}</div>
    </fieldset>
  );
}

function Option({
  name, value, current, label, instant = true,
}: { name: string; value: string; current: string; label: string; instant?: boolean }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-[13px] text-vl-text">
      <input
        type="radio"
        name={name}
        value={value}
        defaultChecked={current === value}
        // Applies at once, except choices that only matter once a range is typed.
        data-autosubmit={instant ? "" : undefined}
      />
      {label}
    </label>
  );
}

export async function WorkshopFilterPanel({ raw }: { raw: RawParams }) {
  const user = await currentUser();
  if (!user) return null;
  const isAdmin = user.role === "admin";
  const f = parseFilters(raw);
  const centres = isAdmin ? await listInstitutes(false) : [];
  const filtered = isFiltered(f);
  const small = "text-xs text-vl-muted";

  // Rebuilt whenever the filters in the address change (e.g. "Clear all"), so the
  // controls always show the filters actually applied, not what was last clicked.
  const formKey = JSON.stringify(f);
  const form = (
    <FilterForm key={formKey} className="filter-panel pb-2">
      <Group title="Status">
        <Option name="status" value="" current={f.status ?? ""} label="All" />
        <Option name="status" value="scheduled" current={f.status ?? ""} label="Scheduled" />
        <Option name="status" value="due" current={f.status ?? ""} label="Results due" />
        <Option name="status" value="completed" current={f.status ?? ""} label="Completed" />
      </Group>

      <Group title="Mode">
        <Option name="mode" value="" current={f.mode ?? ""} label="Online and onsite" />
        <Option name="mode" value="online" current={f.mode ?? ""} label="Online" />
        <Option name="mode" value="onsite" current={f.mode ?? ""} label="Onsite" />
      </Group>

      {isAdmin && (
        <Group title="Nodal centre">
          <select name="centre" defaultValue={f.centre ?? ""} aria-label="Nodal centre" data-autosubmit className="w-full">
            <option value="">All nodal centres</option>
            {centres.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.ncid ? ` (${c.ncid})` : ""}
              </option>
            ))}
          </select>
        </Group>
      )}

      <Group title="Search">
        <input
          type="search"
          name="q"
          defaultValue={f.q ?? ""}
          maxLength={100}
          aria-label="Search"
          placeholder={isAdmin ? "No., centre, NCID or email" : "Workshop No. or email"}
          className="w-full"
        />
        <p className="text-[11px] leading-snug text-vl-muted">
          {isAdmin
            ? "A workshop No. or NCID finds that one exactly; a name or email finds every workshop that includes it."
            : "A workshop No. finds that one; an email finds the workshops that person added."}
        </p>
      </Group>

      <Group title="Date">
        <div className="flex gap-3">
          <Option instant={false} name="dateField" value="workshop" current={f.dateField} label="Workshop" />
          <Option instant={false} name="dateField" value="recorded" current={f.dateField} label="Recorded" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className={`block ${small}`}>
            From
            <input type="date" name="from" defaultValue={f.from ?? ""} className="mt-0.5 w-full" />
          </label>
          <label className={`block ${small}`}>
            To
            <input type="date" name="to" defaultValue={f.to ?? ""} className="mt-0.5 w-full" />
          </label>
        </div>
      </Group>

      <Group title="Number">
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          <Option instant={false} name="numField" value="participants" current={f.numField} label="Participants" />
          <Option instant={false} name="numField" value="usage" current={f.numField} label="Usage" />
          <Option instant={false} name="numField" value="labs" current={f.numField} label="Labs" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className={`block ${small}`}>
            At least
            <input type="number" name="min" min={0} defaultValue={f.min ?? ""} className="mt-0.5 w-full" />
          </label>
          <label className={`block ${small}`}>
            At most
            <input type="number" name="max" min={0} defaultValue={f.max ?? ""} className="mt-0.5 w-full" />
          </label>
        </div>
      </Group>

      {f.showArchived && <input type="hidden" name="archived" value="1" />}
      {f.sort !== "workshop" && <input type="hidden" name="sort" value={f.sort} />}
      {f.dir !== "desc" && <input type="hidden" name="dir" value={f.dir} />}
      <div className="border-t border-vl-border px-4 pt-3">
        {/* Tier 2, compact: "Add workshop" is this screen's one saffron button */}
        <button type="submit" className="secondary w-full justify-center text-center">
          Apply
        </button>
      </div>
    </FilterForm>
  );

  const header = (
    <div className="flex items-center justify-between px-4 pb-2">
      <span className="text-xs font-bold uppercase tracking-wider text-vl-text">Filters</span>
      {filtered && (
        <Link href="/workshops" className="text-xs font-semibold">
          Clear all
        </Link>
      )}
    </div>
  );

  return (
    <section aria-label="Filters" className="border-t-4 border-vl-page pt-3">
      <div className="hidden md:block">
        {header}
        {form}
      </div>
      <details className="md:hidden" open={filtered || undefined}>
        <summary className="cursor-pointer px-4 pb-2 text-sm font-semibold">
          Filters{filtered ? " (on)" : ""}
        </summary>
        {form}
      </details>
    </section>
  );
}
