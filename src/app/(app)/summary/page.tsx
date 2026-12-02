import { redirect } from "next/navigation";

/** The summary lives at the top of the Workshops page, as in the old tool. */
export default function Page() {
  redirect("/workshops");
}
