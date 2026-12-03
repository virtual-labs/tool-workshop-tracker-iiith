"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const main = [
  { href: "/workshops", label: "Workshops" },
  { href: "/templates", label: "Templates" },
  { href: "/feedback", label: "Feedback links" },
];

const admin = [
  { href: "/admin/users", label: "Users" },
  { href: "/admin/institutes", label: "Nodal centres" },
];

/**
 * Same structure as the old tool: a main section, plus an Admin section that
 * only admins see (UI decisions, "Design principles agreed"). Hiding links is
 * a convenience only; every admin page and action checks the role on the server.
 */
export function Sidebar({ isAdmin, children }: { isAdmin: boolean; children?: React.ReactNode }) {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);

  // On phones the nav is a scrolling row; bring the current page's tab into view.
  useEffect(() => {
    navRef.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [pathname]);

  const item = (l: { href: string; label: string }) => {
    const active = pathname === l.href || pathname.startsWith(l.href + "/");
    return (
      <li key={l.href}>
        <Link
          href={l.href}
          aria-current={active ? "page" : undefined}
          className={
            "block whitespace-nowrap rounded-md border-l-4 px-3 py-2 text-sm font-semibold no-underline " +
            (active
              ? "border-vl-primary bg-vl-primary-subtle text-vl-text"
              : "border-transparent text-vl-text hover:bg-vl-tertiary")
          }
        >
          {l.label}
        </Link>
      </li>
    );
  };

  return (
    <aside className="border-b border-vl-border bg-vl-surface md:w-72 md:shrink-0 md:border-b-0 md:border-r">
    <nav ref={navRef} aria-label="Main">
      <div className="flex gap-6 overflow-x-auto px-3 py-2 md:block md:space-y-6 md:px-3 md:py-5">
        <ul className="flex gap-1 md:block md:space-y-1">{main.map(item)}</ul>
        {isAdmin && (
          <div className="flex items-center gap-1 md:block">
            <p className="hidden px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-vl-muted md:block">
              Admin
            </p>
            <ul className="flex gap-1 border-l border-vl-border pl-3 md:block md:space-y-1 md:border-0 md:pl-0">
              {admin.map(item)}
            </ul>
          </div>
        )}
      </div>
    </nav>
    {children}
    </aside>
  );
}
