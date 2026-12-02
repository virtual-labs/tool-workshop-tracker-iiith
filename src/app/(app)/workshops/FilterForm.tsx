"use client";

/**
 * The filters are a GET form, so every filtered view has its own address.
 *
 * In the browser: each range's ends limit each other (the "To" calendar can't
 * go before "From", "At most" can't go below "At least"), so an impossible
 * range is stopped before it is submitted. The server checks again.
 *
 * On submit, empty fields and unused choices are switched off so the address
 * only holds real filters, e.g. /workshops?q=Anurag.
 */
const PAIRS: Record<string, { other: string; attr: "min" | "max" }> = {
  from: { other: "to", attr: "min" }, // "to" may not be earlier than "from"
  to: { other: "from", attr: "max" },
  min: { other: "max", attr: "min" },
  max: { other: "min", attr: "max" },
};

function linkRange(form: HTMLFormElement, changed: HTMLInputElement) {
  const pair = PAIRS[changed.name];
  if (!pair) return;
  const other = form.elements.namedItem(pair.other) as HTMLInputElement | null;
  if (!other) return;
  if (changed.value === "") {
    other.removeAttribute(pair.attr);
    // keep the number fields' floor of 0
    if (other.type === "number" && pair.attr === "min") other.min = "0";
  } else {
    other.setAttribute(pair.attr, changed.value);
  }
}

export function FilterForm({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <form
      method="get"
      action="/workshops"
      className={className}
      ref={(form) => {
        // Apply the limits for values already in the form (e.g. after a reload).
        if (form) for (const name of Object.keys(PAIRS)) {
          const el = form.elements.namedItem(name) as HTMLInputElement | null;
          if (el && el.value) linkRange(form, el);
        }
      }}
      onInput={(e) => linkRange(e.currentTarget, e.target as HTMLInputElement)}
      onSubmit={(e) => {
        const form = e.currentTarget;
        const fields = [...form.elements] as (HTMLInputElement | HTMLSelectElement)[];
        const has = (n: string) => fields.some((el) => el.name === n && el.value !== "");
        for (const el of fields) {
          if (!el.name) continue;
          const unused =
            el.value === "" ||
            (el.name === "dateField" && !has("from") && !has("to")) ||
            (el.name === "numField" && !has("min") && !has("max"));
          if (unused) el.disabled = true;
        }
        setTimeout(() => fields.forEach((el) => (el.disabled = false)), 0);
      }}
    >
      {children}
    </form>
  );
}
