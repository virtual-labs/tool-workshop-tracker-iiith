import { Sidebar } from "@/components/Sidebar";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { requireUser } from "@/server/auth";

/**
 * Every page inside (app) requires a signed-in, registered user.
 * `filters` is a parallel-route slot (see @filters/): the Workshops page puts
 * its filters there, under the navigation; other pages leave it empty.
 */
export default async function AppLayout({
  children,
  filters,
}: {
  children: React.ReactNode;
  filters: React.ReactNode;
}) {
  const user = await requireUser();
  return (
    <>
      <SiteHeader user={user} />
      <div className="flex flex-1 flex-col md:flex-row">
        <Sidebar isAdmin={user.role === "admin"}>{filters}</Sidebar>
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>
      <SiteFooter />
    </>
  );
}
