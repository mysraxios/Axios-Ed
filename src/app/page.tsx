import { redirect } from "next/navigation";

import { getCurrentSession } from "@/auth/session";
import { getRoleHomeRoute } from "@/lib/role-routing";
import { getStartupState } from "@/lib/startup-state";

export default async function HomePage() {
  const startup = await getStartupState();

  if (startup.phase === "configure-server" || startup.phase === "welcome") {
    redirect("/startup");
  }

  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }

  redirect(getRoleHomeRoute(session.user.schoolRole));
}
