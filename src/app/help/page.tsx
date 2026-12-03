import Link from "next/link";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { currentUser } from "@/server/auth";

export const metadata = { title: "Help · Workshop Tracker" };

/*
 * Help, glossary and FAQ. Plain content: edit the lists below to change it.
 * Works signed out too, so people who can't sign in can still read it.
 */

const glossary: [string, string][] = [
  ["Nodal centre", "An institute that partners with Virtual Labs and runs outreach workshops. Each workshop belongs to one nodal centre."],
  ["NCID", "Nodal Centre ID: the official number Virtual Labs gives each nodal centre, e.g. 886."],
  ["Admin", "Manages users, nodal centres, templates and feedback links, and can see and edit every workshop."],
  ["Nodal coordinator", "Records and manages the workshops of their own nodal centre only."],
  ["Expression of Interest", "The form an institute fills in to request a Virtual Labs workshop. The outreach team replies within 5–10 working days to agree a date."],
  ["Mode", "Whether the workshop was online (Zoom, Webex, Google Meet…) or onsite (at the college). The documents to collect differ; see “Documents to collect” below."],
  ["Workshop date", "The day the workshop takes or took place."],
  ["Scheduled", "A planned workshop whose date is still ahead."],
  ["Results due", "A planned workshop whose date has passed, but whose results (participants, usage, documents) haven’t been recorded yet."],
  ["Completed", "A workshop whose results have been recorded. Only completed workshops count towards the participant and usage totals."],
  ["Recorded date", "The day the workshop’s results were submitted to this tracker. Filled in automatically when results are recorded; empty for planned workshops."],
  ["Labs planned", "How many Virtual Labs were planned to be covered in the workshop."],
  ["Usage recorded", "How many usages took place. One usage is counted each time both the content and the simulation of a single experiment are loaded."],
  ["Participants", "How many people took part in the workshop."],
  ["Document links", "Google Drive links to the workshop’s documents: attendance, photographs or a participants’ screenshot, the head-of-college letter, and the workshop report."],
  ["Letter from the head of the college", "Required for every workshop. Confirms that the workshop took place, the number of participants and the date. Virtual Labs shares the template when the date is confirmed."],
  ["Templates", "Standard documents (attendance sheet, workshop report and others) to download, fill in, upload to Drive and link from the workshop record."],
  ["Feedback link", "Each nodal centre’s Google Form, shared with participants to collect their feedback."],
  ["Archive", "Hides a record from lists and totals without deleting it. Admins can restore archived records."],
];

const documents: [string, string, string][] = [
  ["Attendance", "Attendance report exported from the meeting tool (Zoom, Webex, Google Meet…)", "Attendance sheets signed by each participant"],
  ["Evidence of the session", "Screenshot of the participants from the meeting tool", "Photographs of each workshop session"],
  ["Feedback", "Online feedback forms filled in by participants", "Feedback forms filled in by participants"],
  ["Letter from the head of the college", "Required", "Required"],
  ["Workshop report", "Completed report template", "Completed report template"],
];

const processSteps = [
  "The institute checks it meets the requirements for an online or onsite workshop.",
  "It fills in the Expression of Interest form (see Templates).",
  "The Virtual Labs outreach team replies within 5–10 working days; the rest happens by email.",
  "The team confirms a date, and the institute acknowledges it.",
  "The workshop takes place, and the documents above are submitted.",
  "The workshop is recorded in this tracker.",
];

const coordinatorSteps = [
  "Sign in with the Google account an admin registered for you.",
  "Once a workshop date is agreed, plan it: Workshops → Add workshop → “No, plan it”. Enter the date, mode and labs planned. It shows as Scheduled.",
  "Open Templates and download the attendance sheet and report templates before the workshop.",
  "After the workshop, fill them in and upload them, with photographs, to Google Drive. Copy each file’s sharing link.",
  "After the workshop, its status becomes Results due. Select Record results on its row, enter the usage recorded and participants, and paste the Drive links. The form shows exactly which documents that mode needs. (For a workshop you didn’t plan in advance, use Add workshop → “Yes, record its results”.)",
  "All four documents (attendance, photographs or screenshot, head-of-college letter, report) are needed to record results. If some aren’t ready yet, leave the workshop as Results due and record its results once they are.",
  "Select Add workshop. The recorded date and your name are filled in automatically.",
  "Share your centre’s feedback form (Feedback links → Copy link) with the participants.",
];

const adminSteps = [
  "Nodal centres: add each centre with its name and NCID. A centre can’t be archived while it has users or workshops.",
  "Users: add each person with the email of their Google account, a role, and (for coordinators) their nodal centre.",
  "Feedback links: add each centre’s Google Form link.",
  "Templates: add or archive the standard documents.",
  "Workshops: use the filters in the left sidebar, the status cards and the column headings to find, sort and total workshops; Show archived lists archived ones with a Restore button.",
  "Spreadsheets: Download as spreadsheet saves exactly the workshops on screen (with the current filters) as a file for Google Sheets or Excel.",
  "Raw data: in Supabase → Table Editor, the views workshops_readable and users_readable show the data with names instead of ID numbers. Use them to look; make changes in this tracker, which checks the data and keeps its history.",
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
  ["Can I plan a workshop for a future date?", "Yes: Add workshop → “No, plan it”, up to two years ahead. Results can only be recorded once the date has passed."],
  ["How do I get the data into a spreadsheet?", "On the Workshops page, set the filters you want and select Download as spreadsheet. The file opens in Google Sheets or Excel. Coordinators get their own centre’s workshops."],
  ["Why don’t planned workshops count in the totals?", "Participants and usage are only known once a workshop has happened. Planned workshops are counted separately, as Scheduled or Results due."],
  ["I archived a workshop by mistake.", "Ask an admin. They can find it with Show archived on the Workshops page and restore it."],
  ["Why don’t I see other centres’ workshops?", "Coordinators see only their own nodal centre’s workshops. Admins see all of them."],
  ["What if I don’t have every document yet?", "Leave the workshop as Results due. Once all four documents are uploaded to Drive, use Record results. (Admins can save older records that are missing documents; those show “—” in the Documents column.)"],
  ["What does Search find?", "A workshop number (the “No.” column) finds that workshop. An email finds the workshops that person added. Admins can also search by nodal centre name or NCID."],
  ["A Drive link doesn’t open for others.", "Check the file’s sharing setting in Google Drive: it must allow the people who need it (for example “Anyone with the link”)."],
  ["Why is only one button orange?", "Each screen has one orange button for its main action, so it’s always clear what to do next. Other actions use navy or grey buttons."],
];

export default async function HelpPage() {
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
            <h1 className="section-title">Help</h1>
          </div>
          <div className="section-body">
            <nav aria-label="On this page" className="flex flex-wrap gap-4 text-sm">
              <a href="#glossary">What the terms mean</a>
              <a href="#documents">Documents to collect</a>
              <a href="#process">How a workshop is requested</a>
              <a href="#coordinators">For nodal coordinators</a>
              <a href="#admins">For admins</a>
              <a href="#faq">Questions</a>
            </nav>
          </div>
        </section>

        <section className="section" id="glossary">
          <div className="section-head">
            <h2 className="section-title">What the terms mean</h2>
          </div>
          <div className="section-body">
            <dl className="divide-y divide-[var(--vl-divider)]">
              {glossary.map(([term, meaning]) => (
                <div key={term} className="grid gap-1 py-3 sm:grid-cols-[14rem_1fr] sm:gap-4">
                  <dt className="font-semibold">{term}</dt>
                  <dd className="text-vl-text">{meaning}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="section" id="documents">
          <div className="section-head">
            <h2 className="section-title">Documents to collect</h2>
          </div>
          <div className="section-body p-0">
            <div className="relative overflow-x-auto">
              <table>
                <thead>
                  <tr>
                    <th scope="col" className="text-left">Document</th>
                    <th scope="col" className="text-left">Online workshop</th>
                    <th scope="col" className="text-left">Onsite workshop</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.map(([doc, online, onsite]) => (
                    <tr key={doc}>
                      <th scope="row" className="text-left normal-case tracking-normal">{doc}</th>
                      <td className="text-left">{online}</td>
                      <td className="text-left">{onsite}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted px-5 py-3 text-sm">
              Upload each to Google Drive and paste its link into the workshop record. Feedback forms are collected
              through your centre’s feedback link (see Feedback links).
            </p>
          </div>
        </section>

        <section className="section" id="process">
          <div className="section-head">
            <h2 className="section-title">How a workshop is requested</h2>
          </div>
          <div className="section-body">
            <ol className="list-decimal space-y-2 pl-5">
              {processSteps.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </div>
        </section>

        <section className="section" id="coordinators">
          <div className="section-head">
            <h2 className="section-title">For nodal coordinators: recording a workshop</h2>
          </div>
          <div className="section-body">
            <ol className="list-decimal space-y-2 pl-5">
              {coordinatorSteps.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </div>
        </section>

        <section className="section" id="admins">
          <div className="section-head">
            <h2 className="section-title">For admins</h2>
          </div>
          <div className="section-body">
            <ul className="list-disc space-y-2 pl-5">
              {adminSteps.map((s) => <li key={s}>{s}</li>)}
            </ul>
          </div>
        </section>

        <section className="section" id="faq">
          <div className="section-head">
            <h2 className="section-title">Questions</h2>
          </div>
          <div className="section-body divide-y divide-[var(--vl-divider)]">
            {faq.map(([qn, answer]) => (
              <details key={qn} className="py-3">
                <summary className="cursor-pointer font-semibold">{qn}</summary>
                <div className="mt-2">{answer}</div>
              </details>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
