import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { currentUser } from "@/server/auth";

/** Shared frame for the User Guide and Help & FAQ pages. Both work signed out too. */
export async function HelpLayout({
  title,
  intro,
  contents,
  children,
}: {
  title: string;
  intro: React.ReactNode;
  contents: [string, string][];
  children: React.ReactNode;
}) {
  const user = await currentUser();
  return (
    <>
      <SiteHeader user={user} />
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-6 sm:px-6">
        <p>
          <Link href={user ? "/workshops" : "/signin"}>← Back to {user ? "Workshop Tracker" : "sign in"}</Link>
        </p>
        <section className="section">
          <div className="section-head">
            <h1 className="section-title">{title}</h1>
          </div>
          <div className="section-body space-y-3">
            <p>{intro}</p>
            <nav aria-label="On this page" className="flex flex-wrap gap-4 text-sm">
              {contents.map(([id, label]) => (
                <a key={id} href={`#${id}`}>
                  {label}
                </a>
              ))}
            </nav>
          </div>
        </section>
        {children}
      </main>
      <SiteFooter />
    </>
  );
}

export function HelpSection({ id, title, children, flush }: { id: string; title: string; children: React.ReactNode; flush?: boolean }) {
  return (
    <section className="section scroll-mt-4" id={id}>
      <div className="section-head">
        <h2 className="section-title">{title}</h2>
      </div>
      <div className={flush ? "section-body p-0" : "section-body"}>{children}</div>
    </section>
  );
}
