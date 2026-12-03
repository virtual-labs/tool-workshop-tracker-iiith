"use client";

/**
 * The filters are a GET form, so every filtered view has its own address.
 *
 * - Controls marked data-autosubmit (status, mode, nodal centre) apply as soon
 *   as they change. Text, dates and numbers wait for the Apply button, so the
 *   page doesn't reload on every keystroke.
 * - Each range's ends limit each other in the browser ("To" can't be before
 *   "From"; "At most" can't be below "At least"). The server checks again.
 * - On submit, empty fields and unused choices are switched off so the address
 *   only holds real filters, e.g. /workshops?status=due.
 */
const PAIRS: Record<string, { other: string; attr: "min" | "max" }> = {
  from: { other: "to", attr: "min" },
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
    if (other.type === "number" && pair.attr === "min") other.min = "0";
  } else {
    other.setAttribute(pair.attr, changed.value);
  }
}

/** The value of a field, whether it's a single input/select or a group of radio buttons. */
function valueOf(form: HTMLFormElement, name: string): string {
  const item = form.elements.namedItem(name);
  if (!item) return "";
  return item instanceof RadioNodeList ? item.value : (item as HTMLInputElement).value;
}

export function FilterForm({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <form
      method="get"
      action="/workshops"
      className={className}
      ref={(form) => {
        if (form) for (const name of Object.keys(PAIRS)) {
          const el = form.elements.namedItem(name) as HTMLInputElement | null;
          if (el && el.value) linkRange(form, el);
        }
      }}
      onInput={(e) => linkRange(e.currentTarget, e.target as HTMLInputElement)}
      onChange={(e) => {
        const el = e.target as HTMLElement;
        if (el.hasAttribute("data-autosubmit")) e.currentTarget.requestSubmit();
      }}
      onSubmit={(e) => {
        const form = e.currentTarget;
        const has = (n: string) => valueOf(form, n) !== "";
        const fields = [...form.elements] as (HTMLInputElement | HTMLSelectElement)[];
        for (const el of fields) {
          if (!el.name) continue;
          const unused =
            (el instanceof HTMLInputElement && el.type === "radio" && (!el.checked || el.value === "")) ||
            el.value === "" ||
            (el.name === "dateField" && (!has("from") && !has("to") || el.value === "workshop")) ||
            (el.name === "numField" && (!has("min") && !has("max") || el.value === "participants"));
          if (unused) el.disabled = true;
        }
        setTimeout(() => fields.forEach((el) => (el.disabled = false)), 0);
      }}
    >
      {children}
    </form>
  );
}
