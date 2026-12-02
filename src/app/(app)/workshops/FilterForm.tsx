"use client";

/**
 * The filters are a plain GET form. Before it submits, empty fields and
 * default choices are switched off so the address only holds real filters,
 * e.g. /workshops?q=Anurag instead of ?dateField=workshop&from=&to=…&q=Anurag.
 */
const DEFAULTS: Record<string, string> = { dateField: "workshop", numField: "participants" };

export function FilterForm({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <form
      method="get"
      action="/workshops"
      className={className}
      onSubmit={(e) => {
        const form = e.currentTarget;
        const fields = [...form.elements] as (HTMLInputElement | HTMLSelectElement)[];
        // A date or number choice only matters if a range was entered for it.
        const has = (n: string) => fields.some((el) => el.name === n && el.value !== "");
        for (const el of fields) {
          if (!el.name) continue;
          const unused =
            el.value === "" ||
            (el.name === "dateField" && !has("from") && !has("to")) ||
            (el.name === "numField" && !has("min") && !has("max")) ||
            (DEFAULTS[el.name] === el.value && el.name !== "dateField" && el.name !== "numField");
          if (unused) el.disabled = true;
        }
        // Re-enable after the browser has read the form, in case navigation is slow.
        setTimeout(() => fields.forEach((el) => (el.disabled = false)), 0);
      }}
    >
      {children}
    </form>
  );
}
