import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { requireApiPermission, ApiAuthorizationError } from "@/auth/api-authorization";
import { getSchoolDB } from "@/db";
import { financialAuditLogs } from "@/db/schema";

export async function GET(request: Request) {
  try {
    await requireApiPermission(request, "finance.approve");
    const db = await getSchoolDB();
    const logs = await db.select().from(financialAuditLogs)
      .orderBy(desc(financialAuditLogs.createdAt)).limit(200);
    return NextResponse.json({ logs });
  } catch (error) {
    const status = error instanceof ApiAuthorizationError ? error.status : 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to load finance audit history." }, { status });
  }
}
