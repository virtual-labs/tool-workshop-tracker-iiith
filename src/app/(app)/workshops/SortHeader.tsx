import Link from "next/link";
import type { SortKey, WorkshopFilters } from "@/server/workshops";
import { hrefWith } from "./params";

/** A <th> using the theme's sort styles: saffron underline and arrow on the sorted column. */
export function SortHeader({ f, col, label, left }: { f: WorkshopFilters; col: SortKey; label: string; left?: boolean }) {
  const active = f.sort === col;
  // First click on a new column: dates and numbers newest/largest first; names A→Z; status Scheduled first.
  const firstDir = col === "centre" || col === "status" ? "asc" : "desc";
  const nextDir = active ? (f.dir === "asc" ? "desc" : "asc") : firstDir;
  return (
    <th
      scope="col"
      className={left ? "text-left" : undefined}
      aria-sort={active ? (f.dir === "asc" ? "ascending" : "descending") : undefined}
    >
      <Link href={hrefWith(f, { sort: col, dir: nextDir, page: 1 })} className="sort-column no-underline" scroll={false}>
        {label}
        <span className="sort-indicator" aria-hidden="true">
          {active ? (f.dir === "asc" ? "▲" : "▼") : "↕"}
        </span>
      </Link>
    </th>
  );
}
