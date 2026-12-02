import Link from "next/link";
import { headerButton } from "./headerButton";
import { SignOutButton } from "./SignOutButton";

interface Props {
  user?: { email: string; role: "admin" | "coordinator" } | null;
}

const roleLabel = { admin: "Admin", coordinator: "Nodal coordinator" } as const;

/** Navy top bar from the shared theme. Help/Sign out are Tier 4 utility buttons. */
export function SiteHeader({ user }: Props) {
  return (
    <header className="topnav">
      <div>
        <div className="nav-title">Workshop Tracker</div>
        <p className="nav-sub">Virtual Labs · IIIT Hyderabad</p>
      </div>
      <div className="ml-auto flex items-center gap-3">
        {user && (
          <div className="hidden text-right sm:block">
            <div className="text-sm text-white">{user.email}</div>
            <div className="nav-sub">{roleLabel[user.role]}</div>
          </div>
        )}
        {/* Tier 4 utility (ghost) style, as a link */}
        <Link href="/help" className={headerButton}>
          Help
        </Link>
        {user && <SignOutButton />}
      </div>
    </header>
  );
}
