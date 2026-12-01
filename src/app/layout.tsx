import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Workshop Tracker · Virtual Labs",
  description: "Plan and record Virtual Labs outreach workshops.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN">
      <body className="flex min-h-dvh flex-col">
        <header className="topnav">
          <div>
            <div className="nav-title">Workshop Tracker</div>
            <p className="nav-sub">Virtual Labs · IIIT Hyderabad</p>
          </div>
          {/* Help and Sign out (Tier 4 utility) arrive with auth in Phase 1. */}
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          {children}
        </main>

        <footer>
          Virtual Labs ·{" "}
          <a href="https://github.com/virtual-labs/tool-workshop-tracker-iiith">
            Source on GitHub
          </a>
        </footer>
      </body>
    </html>
  );
}
