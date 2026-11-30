import { redirect } from "next/navigation";

/** The Strategy tab became Missions; old links and installed shortcuts land there. */
export default function Page() {
  redirect("/missions");
}
