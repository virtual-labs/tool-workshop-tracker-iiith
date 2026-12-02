import { redirect } from "next/navigation";

/** The workshops list is the tool's home page. */
export default function Home() {
  redirect("/workshops");
}
