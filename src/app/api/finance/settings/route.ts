import { NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { requireApiPermission, ApiAuthorizationError } from "@/auth/api-authorization";
import { getSchoolDB } from "@/db";
import {
  financeSettings, financialAuditLogs, financialTransactions, financialAccounts, feeStructures,
  studentInvoices, studentPayments, staffSalaryStructures, payrollPeriods,
  payrollItems, staffAdvances, schoolExpenses, otherIncome,
} from "@/db/schema";
import { ensureFinanceSettings, nowIso } from "@/lib/finance-server";

export async function GET(request: Request) {
  try {
    const session = await requireApiPermission(request, "finance.read");
    const db = await getSchoolDB();
    const settings = await ensureFinanceSettings(db, session.user.id);
    return NextResponse.json({ settings });
  } catch (error) {
    const status = error instanceof ApiAuthorizationError ? error.status : 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to load finance settings." }, { status });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await requireApiPermission(request, "finance.settings");
    const db = await getSchoolDB();
    const current = await ensureFinanceSettings(db, session.user.id);
    const body = await request.json() as Record<string, unknown>;
    const currencyCode = String(body.currencyCode ?? current.currencyCode).trim().toUpperCase();
    const currencyScale = Number(body.currencyScale ?? current.currencyScale);
    const invoicePrefix = String(body.invoicePrefix ?? current.invoicePrefix).trim().toUpperCase();
    const receiptPrefix = String(body.receiptPrefix ?? current.receiptPrefix).trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(currencyCode) || !Number.isInteger(currencyScale) || currencyScale < 0 || currencyScale > 4 ||
        !/^[A-Z0-9-]{1,8}$/.test(invoicePrefix) || !/^[A-Z0-9-]{1,8}$/.test(receiptPrefix)) {
      return NextResponse.json({ error: "Currency must be a 3-letter code, scale 0–4, and prefixes 1–8 letters/numbers." }, { status: 400 });
    }
    const currencyChanged = currencyCode !== current.currencyCode || currencyScale !== current.currencyScale;
    if (currencyChanged) {
      const counts = await Promise.all([
        db.select({ count: sql<number>`count(*)` }).from(financialTransactions),
        db.select({ count: sql<number>`count(*)` }).from(financialAccounts),
        db.select({ count: sql<number>`count(*)` }).from(feeStructures),
        db.select({ count: sql<number>`count(*)` }).from(studentInvoices),
        db.select({ count: sql<number>`count(*)` }).from(studentPayments),
        db.select({ count: sql<number>`count(*)` }).from(staffSalaryStructures),
        db.select({ count: sql<number>`count(*)` }).from(payrollPeriods),
        db.select({ count: sql<number>`count(*)` }).from(payrollItems),
        db.select({ count: sql<number>`count(*)` }).from(staffAdvances),
        db.select({ count: sql<number>`count(*)` }).from(schoolExpenses),
        db.select({ count: sql<number>`count(*)` }).from(otherIncome),
      ]);
      const hasRecords = counts.some(([row]) => Number(row?.count ?? 0) > 0);
      if (hasRecords) {
        return NextResponse.json({ error: "Currency and decimal places are locked after the first financial record. Create a new accounting period/currency migration with the principal before changing them." }, { status: 409 });
      }
    }
    const now = nowIso();
    await db.update(financeSettings).set({ currencyCode, currencyScale, invoicePrefix, receiptPrefix, updatedAt: now, updatedByUserId: session.user.id }).where(eq(financeSettings.id, "default"));
    await db.insert(financialAuditLogs).values({ id: randomUUID(), entityType: "finance_settings", entityId: "default", action: "updated", details: JSON.stringify({ currencyCode, currencyScale, invoicePrefix, receiptPrefix }), actorUserId: session.user.id, createdAt: now });
    return NextResponse.json({ success: true, settings: { ...current, currencyCode, currencyScale, invoicePrefix, receiptPrefix, updatedAt: now, updatedByUserId: session.user.id } });
  } catch (error) {
    const status = error instanceof ApiAuthorizationError ? error.status : 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to update finance settings." }, { status });
  }
}
