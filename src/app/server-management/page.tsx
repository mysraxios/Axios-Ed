import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getRequestSession } from "@/auth/session";
import { centralDb } from "@/db/central";
import { user } from "@/db/centeral-schema";
import { eq } from "drizzle-orm";
import { isLocalManagementRequest } from "@/lib/server-management";
import ServerManagementClient from "@/components/server-management/ServerManagementClient";

export const dynamic = "force-dynamic";

export default async function ServerManagementPage() {
  const requestHeaders = await headers();
  if (!isLocalManagementRequest(requestHeaders)) redirect("/startup");

  const current = await getRequestSession(requestHeaders);
  if (current?.user) {
    const [account] = await centralDb
      .select({ schoolRole: user.schoolRole })
      .from(user)
      .where(eq(user.id, current.user.id))
      .limit(1);

    if (account?.schoolRole !== "principal") redirect("/dashboard");
  }

  return (
    <ServerManagementClient />
  );
}
