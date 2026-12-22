import Image from "next/image";
import Link from "next/link";
import { headerButton } from "./headerButton";
import { SignOutButton } from "./SignOutButton";

interface Props {
  user?: { email: string; name: string | null; role: "admin" | "coordinator" } | null;
}

const roleLabel = { admin: "Admin", coordinator: "Nodal coordinator" } as const;

/** Navy top bar from the shared theme. User Guide, Help & FAQ and Sign out are Tier 4 utility buttons. */
export function SiteHeader({ user }: Props) {
  return (
    <header className="topnav flex-wrap">
      <Link href={user ? "/workshops" : "/signin"} className="flex items-center gap-3 no-underline">
        {/* The logo is made for light backgrounds, so it sits on a white panel on the navy bar. */}
        <span className="rounded-md bg-white px-2 py-1">
          <Image src="/vlabs-logo.png" alt="Virtual Labs" width={77} height={40} priority className="block h-10 w-auto" />
        </span>
        <span>
          <span className="nav-title block">Workshop Tracker</span>
          <span className="nav-sub block">IIIT Hyderabad</span>
        </span>
      </Link>
      <div className="ml-auto flex flex-wrap items-center justify-end gap-2 sm:gap-3">
        <Link href="/guide" className={headerButton}>
          User Guide
        </Link>
        <Link href="/help" className={headerButton}>
          Help &amp; FAQ
        </Link>
        {user && (
          <div className="hidden text-right md:block" title={user.email}>
            <div className="max-w-56 truncate text-sm font-semibold text-white">{user.name || user.email}</div>
            <div className="nav-sub">{roleLabel[user.role]}</div>
          </div>
        )}
        {user && <SignOutButton />}
      </div>
    </header>
  );
}
