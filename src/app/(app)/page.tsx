/*
 * Placeholder home page for the scaffold. It exists to show that the shared
 * theme is wired in correctly on every preview deployment. Replace it with
 * the workshops list in Phase 2.
 */

import { requireUser } from "@/server/auth";

const checks = [
  { item: "Navy top bar and footer", status: "Completed" },
  { item: "Section card with navy header", status: "Completed" },
  { item: "Sign in with Google", status: "Completed" },
  { item: "Supabase connection", status: "Completed" },
  { item: "Workshops list", status: "Scheduled" },
] as const;

const badge: Record<(typeof checks)[number]["status"], string> = {
  Completed: "bg-vl-mint",
  Scheduled: "bg-vl-pink",
};

export default async function Home() {
  const user = await requireUser();
  return (
    <>
      <section className="section">
        <div className="section-head">
          <h1 className="section-title">Scaffold check</h1>
          {/* Tier 1 — the single saffron button on this screen */}
          <button type="button">Primary action</button>
        </div>
        <div className="section-body space-y-4">
          <p className="muted">
            Signed in as <strong className="text-vl-text">{user.email}</strong> ({user.role}).
            If this page shows a navy header, one saffron button and the grey
            page background, the VLabs theme is loading correctly.
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="secondary">Secondary (Tier 2)</button>
            <button type="button" className="tertiary">Tertiary (Tier 3)</button>
            <button type="button" className="refresh">Refresh</button>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Build progress</h2>
        </div>
        <div className="section-body p-0">
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th scope="col" className="text-left">Item</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {checks.map((c) => (
                  <tr key={c.item}>
                    <td className="text-left">{c.item}</td>
                    <td>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold text-vl-text ${badge[c.status]}`}>
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  );
}
