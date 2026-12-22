import Link from "next/link";
import { HelpLayout, HelpSection } from "@/components/HelpLayout";

export const metadata = { title: "Help & FAQ · Workshop Tracker" };

/*
 * Help & FAQ: what things mean, and what to do when stuck. (Step-by-step
 * instructions live in the User Guide, /guide.) Edit the lists to change it.
 */

const glossary: [string, string][] = [
  ["Workshop ID", "A workshop’s own number, which never changes. Planned workshops show a P (Workshop-P191); once results are recorded, the P goes (Workshop-191)."],
  ["S. No.", "The row’s position in the list on screen. It changes with sorting and filters; the Workshop ID doesn’t."],
  ["Nodal centre", "An institute that partners with Virtual Labs and runs outreach workshops. Each workshop belongs to one nodal centre."],
  ["NCID", "Nodal Centre ID: the official number Virtual Labs gives each nodal centre, e.g. 886."],
  ["Admin", "Manages users, nodal centres, templates and feedback links, and can see and edit every workshop."],
  ["Nodal coordinator", "Plans and records the workshops of their own nodal centre only."],
  ["Expression of Interest", "The form an institute fills in to request a Virtual Labs workshop."],
  ["Mode", "Whether the workshop is online (Zoom, Webex, Google Meet…) or onsite (at the college). The documents differ; see the User Guide."],
  ["Scheduled", "A planned workshop whose date is still ahead."],
  ["Results due", "A planned workshop whose date has passed, but whose results haven’t been recorded yet."],
  ["Completed", "A workshop whose results have been recorded. Only completed workshops count towards the participant and usage totals."],
  ["Workshop date", "The day the workshop takes or took place."],
  ["Recorded date", "The day the workshop’s results were submitted to this tracker. Filled in automatically; empty for planned workshops."],
  ["Labs planned", "How many Virtual Labs were planned to be covered in the workshop."],
  ["Usage recorded", "How many usages took place. One usage is counted each time both the content and the simulation of a single experiment are loaded."],
  ["Participants", "How many people took part in the workshop."],
  ["Workshop Attendance Sheet", "The attendance record: a meeting-tool export for online workshops, signed sheets for onsite ones."],
  ["Workshop Report", "The completed report template, signed by the head of the college. (It is also the head-of-college letter; there is no separate letter.)"],
  ["Templates", "Standard documents (attendance sheet, report and others) to download, fill in, upload to Drive and link from the workshop record."],
  ["Feedback link", "Each nodal centre’s Google Form, shared with participants to collect their feedback."],
  ["Archive", "Hides a record from lists and totals without deleting it. Admins can restore archived records."],
];

const faq: [string, React.ReactNode][] = [
  [
    "I can’t sign in.",
    <>
      Your email must be registered by an admin, and it must be a Google account. A non-Gmail address (for example
      your institute email) can become a Google account at{" "}
      <a href="https://accounts.google.com/signup" target="_blank" rel="noopener noreferrer">accounts.google.com/signup</a>{" "}
      → “Use my current email address instead”.
    </>,
  ],
  ["It says sign-in is temporarily unavailable.", "The tracker can’t reach its database for a moment. Wait a few minutes and try again; if it continues, tell an admin."],
  ["Why does a workshop ID have a P?", "The P means the workshop is planned and its results aren’t recorded yet. The number stays the same when the P goes."],
  ["What does Search find?", "A workshop ID (Workshop-P191, P191 or 191), a workshop date (20-11-2026) or month (Nov 2026), or the name or email of whoever added it. Admins can also search by NCID or nodal centre name."],
  ["Can I plan a workshop for a future date?", "Yes, up to two years ahead. Results can only be recorded once the date has passed."],
  ["I can’t save the results: it says documents are missing.", "All three documents (attendance sheet, photographs or screenshot, report) are needed. If some aren’t ready, leave the workshop as Results due and record its results once they are."],
  ["Why don’t planned workshops count in the totals?", "Participants and usage are only known once a workshop has happened. Planned workshops are counted separately, as Scheduled or Results due."],
  ["Why don’t I see other centres’ workshops?", "Coordinators see only their own nodal centre’s workshops. Admins see all of them."],
  ["I archived a workshop by mistake.", "Ask an admin. They can find it with Show archived on the Workshops page and restore it."],
  ["A Drive link doesn’t open for others.", "Check the file’s sharing setting in Google Drive: it must allow the people who need it (for example “Anyone with the link”)."],
  ["How do I get the data into a spreadsheet?", "On the Workshops page, set the filters you want and select Download as spreadsheet. The file opens in Google Sheets or Excel."],
  ["The tracker shows my email instead of my name.", "Ask an admin to add your name on the Users page."],
  ["Why is only one button orange?", "Each screen has one orange button for its main action, so it’s always clear what to do next."],
];

export default function HelpPage() {
  return (
    <HelpLayout
      title="Help & FAQ"
      intro={
        <>
          What the tracker’s terms mean, and answers to common questions. For step-by-step instructions, see the{" "}
          <Link href="/guide">User Guide</Link>.
        </>
      }
      contents={[
        ["faq", "Questions"],
        ["glossary", "What the terms mean"],
      ]}
    >
      <HelpSection id="faq" title="Questions">
        <div className="divide-y divide-[var(--vl-divider)]">
          {faq.map(([qn, answer]) => (
            <details key={qn} className="py-3">
              <summary className="cursor-pointer font-semibold">{qn}</summary>
              <div className="mt-2">{answer}</div>
            </details>
          ))}
        </div>
      </HelpSection>
      <HelpSection id="glossary" title="What the terms mean">
        <dl className="divide-y divide-[var(--vl-divider)]">
          {glossary.map(([term, meaning]) => (
            <div key={term} className="grid gap-1 py-3 sm:grid-cols-[14rem_1fr] sm:gap-4">
              <dt className="font-semibold">{term}</dt>
              <dd className="text-vl-text">{meaning}</dd>
            </div>
          ))}
        </dl>
      </HelpSection>
    </HelpLayout>
  );
}
