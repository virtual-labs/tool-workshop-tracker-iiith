import { requireUser } from "@/server/auth";

/** Admin pages: coordinators are sent back to the home page. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireUser("admin");
  return children;
}
