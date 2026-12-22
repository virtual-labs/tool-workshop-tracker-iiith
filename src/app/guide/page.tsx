import Link from "next/link";
import { HelpLayout, HelpSection } from "@/components/HelpLayout";

export const metadata = { title: "User Guide · Workshop Tracker" };

/*
 * User Guide: how to do things, step by step. (What things mean and what to do
 * when stuck lives on the Help & FAQ page, /help.) Edit the lists to change it.
 */

const processSteps = [
  "The institute checks it meets the requirements for an online or onsite workshop.",
  "It fills in the Expression of Interest form (see Templates).",
  "The Virtual Labs outreach team replies within 5–10 working days; the rest happens by email.",
  "The team confirms a date, and the institute acknowledges it.",
  "The workshop is planned in this tracker. It shows as Scheduled, with an ID like Workshop-P191.",
  "The workshop takes place, and the documents below are collected.",
  "Its results are recorded in this tracker. It becomes Completed, and its ID becomes Workshop-191.",
];

const documents: [string, string, string][] = [
  ["Workshop Attendance Sheet", "Attendance report exported from the meeting tool (Zoom, Webex, Google Meet…)", "Attendance sheets signed by each participant"],
  ["Evidence of the session", "Screenshot of the participants from the meeting tool", "Photographs of each workshop session"],
  ["Workshop Report", "Completed report template, signed by the head of the college", "Completed report template, signed by the head of the college"],
  ["Feedback", "Participants fill in the centre’s feedback form", "Participants fill in the centre’s feedback form"],
];

const planSteps = [
  "Go to Workshops and select Add workshop.",
  "Answer “Has this workshop already taken place?” with No, plan it.",
  "Enter the date (up to two years ahead) and choose online or onsite. Labs planned is optional at this stage.",
  "Select Save plan. The workshop appears as Scheduled, with an ID like Workshop-P191.",
];

const recordSteps = [
  "Before the workshop, download the attendance sheet and report templates from Templates.",
  "After the workshop, upload the three documents to Google Drive and copy each file’s sharing link (set to “Anyone with the link”).",
  "On the Workshops page, find the workshop (its status is now Results due) and select Record results.",
  "Enter labs planned, usage recorded and participants, and paste the three Drive links. The form shows exactly which documents your workshop’s mode needs.",
  "Select Save results. The recorded date and your name are filled in automatically; the ID loses its P (Workshop-191).",
  "Share your centre’s feedback form with participants: Feedback links → Copy link.",
];

const findSteps = [
  "Use the status cards (Scheduled, Results due, Completed) in the Totals section to show one kind of workshop.",
  "Use Search, next to the status cards. Type a workshop ID (Workshop-P191, P191 or 191), a date (20-11-2026), a month (Nov 2026 or 11-2026), or an email. Admins can also type an NCID or a nodal centre name.",
  "Use the filters on the left for mode, a date range or a number range. Status and mode apply at once; dates and numbers apply when you select Apply.",
  "Select a column heading to sort by it; select it again to reverse.",
  "Select Download as spreadsheet to save exactly the workshops on screen, for Google Sheets or Excel.",
];

const adminSteps = [
  "Nodal centres: add each centre with its name and NCID. A centre can’t be archived while it has users or workshops.",
  "Users: add each person with their name, the email of their Google account, a role and (for coordinators) their nodal centre. The name is what the tracker shows.",
  "Feedback links: add each centre’s Google Form link.",
  "Templates: add or archive the standard documents.",
  "Workshops: admins see every centre, can filter by nodal centre, and can use Show archived to restore archived workshops. Admins can save older records that are missing documents.",
  "Raw data: in Supabase → Table Editor, the views workshops_readable and users_readable show the data with names instead of ID numbers. Use them to look; make changes in this tracker, which checks the data and keeps its history.",
];

const Steps = ({ items }: { items: string[] }) => (
  <ol className="list-decimal space-y-2 pl-5">
    {items.map((s) => (
      <li key={s}>{s}</li>
    ))}
  </ol>
);

export default function GuidePage() {
  return (
    <HelpLayout
      title="User Guide"
      intro={
        <>
          How to plan, record and find workshops. For what terms mean and what to do when something goes wrong, see{" "}
          <Link href="/help">Help &amp; FAQ</Link>.
        </>
      }
      contents={[
        ["process", "How a workshop happens"],
        ["documents", "Documents to collect"],
        ["plan", "Plan a workshop"],
        ["record", "Record results"],
        ["find", "Find and export workshops"],
        ["admins", "For admins"],
      ]}
    >
      <HelpSection id="process" title="How a workshop happens, from request to record">
        <Steps items={processSteps} />
      </HelpSection>
      <HelpSection id="documents" title="Documents to collect" flush>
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
          All three documents are needed to record results. Feedback is collected through your centre’s feedback form.
        </p>
      </HelpSection>
      <HelpSection id="plan" title="Plan a workshop (before it happens)">
        <Steps items={planSteps} />
      </HelpSection>
      <HelpSection id="record" title="Record results (after it happens)">
        <Steps items={recordSteps} />
        <p className="muted mt-3 text-sm">
          A workshop you didn’t plan in advance: Add workshop → “Yes, record its results”.
        </p>
      </HelpSection>
      <HelpSection id="find" title="Find and export workshops">
        <Steps items={findSteps} />
      </HelpSection>
      <HelpSection id="admins" title="For admins">
        <ul className="list-disc space-y-2 pl-5">
          {adminSteps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </HelpSection>
    </HelpLayout>
  );
}
