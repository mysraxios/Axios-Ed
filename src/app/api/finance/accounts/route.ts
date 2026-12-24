import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { requireApiPermission, ApiAuthorizationError } from "@/auth/api-authorization";
import { getSchoolDB } from "@/db";
import { financialAccounts, financialTransactions, financialAuditLogs } from "@/db/schema";
import { ensureFinanceSettings, moneyToMinor, nowIso } from "@/lib/finance-server";

export async function GET(request: Request) {
  try {
    const session = await requireApiPermission(request, "finance.read");
    const db = await getSchoolDB();
    await ensureFinanceSettings(db, session.user.id);
    const accounts = await db.select().from(financialAccounts).orderBy(financialAccounts.name);
    const transactions = await db.select().from(financialTransactions).where(eq(financialTransactions.status, "posted"));
    const balances = accounts.map((account) => {
      const movement = transactions.filter((item) => item.accountId === account.id)
        .reduce((sum, item) => sum + (item.direction === "inflow" ? item.amount : -item.amount), 0);
      return { ...account, balance: account.openingBalance + movement };
    });
    return NextResponse.json({ accounts: balances });
  } catch (error) {
    const status = error instanceof ApiAuthorizationError ? error.status : 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to load accounts." }, { status });
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireApiPermission(request, "finance.settings");
    const db = await getSchoolDB();
    const settings = await ensureFinanceSettings(db, session.user.id);
    const body = await request.json() as Record<string, unknown>;
    const name = String(body.name ?? "").trim();
    const accountType = String(body.accountType ?? "cash");
    const opening = Number(body.openingBalance ?? 0);
    if (!name || !["cash", "bank", "mobile_wallet"].includes(accountType) || !Number.isFinite(opening) || opening < 0) {
      return NextResponse.json({ error: "Enter a valid account name, type and opening balance." }, { status: 400 });
    }
    const id = randomUUID();
    const now = nowIso();
    await db.insert(financialAccounts).values({
      id, name, accountType, openingBalance: moneyToMinor(opening, settings.currencyScale),
      isActive: true, createdAt: now, createdByUserId: session.user.id,
    });
    await db.insert(financialAuditLogs).values({
      id: randomUUID(), entityType: "financial_account", entityId: id, action: "created",
      details: JSON.stringify({ name, accountType, openingBalance: opening }),
      actorUserId: session.user.id, createdAt: now,
    });
    return NextResponse.json({ success: true, id }, { status: 201 });
  } catch (error) {
    const status = error instanceof ApiAuthorizationError ? error.status : 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to create account." }, { status });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requireApiPermission(request, "finance.settings");
    const db = await getSchoolDB();
    const body = await request.json() as Record<string, unknown>;
    const id = String(body.id ?? "");
    const name = String(body.name ?? "").trim();
    const isActive = body.isActive;
    if (!id || !name || typeof isActive !== "boolean") return NextResponse.json({ error: "Account, name and active status are required." }, { status: 400 });
    await db.update(financialAccounts).set({ name, isActive }).where(eq(financialAccounts.id, id));
    await db.insert(financialAuditLogs).values({
      id: randomUUID(), entityType: "financial_account", entityId: id, action: "updated",
      details: JSON.stringify({ name, isActive }), actorUserId: session.user.id, createdAt: nowIso(),
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    const status = error instanceof ApiAuthorizationError ? error.status : 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to update account." }, { status });
  }
}
