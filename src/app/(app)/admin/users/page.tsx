import Link from "next/link";
import { requireUser } from "@/server/auth";
import { listInstitutes } from "@/server/institutes";
import { listUsers } from "@/server/users";
import { AddUserForm } from "./AddUserForm";
import { UserTableRow } from "./UserTableRow";

export const metadata = { title: "Users · Workshop Tracker" };

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ removed?: string }>;
}) {
  const me = await requireUser("admin");
  const showRemoved = (await searchParams).removed === "1";
  const [users, institutes] = await Promise.all([listUsers(showRemoved), listInstitutes(false)]);
  const options = institutes.map((i) => ({ id: i.id, name: i.ncid ? `${i.name} (${i.ncid})` : i.name }));
  const activeCount = users.filter((u) => !u.removedAt).length;

  return (
    <div className="space-y-6">
      <section className="section">
        <div className="section-head">
          <h1 className="section-title">Add a user</h1>
        </div>
        <div className="section-body">
          <AddUserForm institutes={options} />
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Users ({activeCount})</h2>
          <Link href={showRemoved ? "/admin/users" : "/admin/users?removed=1"} className="text-sm text-white">
            {showRemoved ? "Hide removed" : "Show removed"}
          </Link>
        </div>
        <div className="section-body p-0">
          <div className="relative overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th scope="col" className="text-left">User</th>
                  <th scope="col">Role</th>
                  <th scope="col">Nodal centre</th>
                  <th scope="col">Added</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <UserTableRow
                    key={u.id}
                    isMe={u.id === me.id}
                    institutes={options}
                    user={{
                      id: u.id,
                      email: u.email,
                      name: u.name,
                      role: u.role,
                      instituteId: u.instituteId,
                      instituteName: u.instituteName,
                      added: dateFmt.format(u.createdAt),
                      removed: u.removedAt ? dateFmt.format(u.removedAt) : null,
                    }}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
