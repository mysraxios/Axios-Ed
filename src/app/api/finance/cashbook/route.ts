import { NextResponse } from "next/server";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { requireApiPermission, ApiAuthorizationError } from "@/auth/api-authorization";
import { getSchoolDB } from "@/db";
import {
  expenseCategories, schoolExpenses, otherIncome, financialAccounts,
  financialTransactions, financialAuditLogs,
} from "@/db/schema";
import {
  ensureFinanceSettings, moneyToMinor, nowIso, auditFinance,
  recordCashTransaction, reverseCashTransaction,
} from "@/lib/finance-server";

export async function GET(request: Request) {
  try {
    const session = await requireApiPermission(request, "finance.read");
    const db = await getSchoolDB();
    await ensureFinanceSettings(db, session.user.id);
    const [categories, expenses, income, accounts, transactions] = await Promise.all([
      db.select().from(expenseCategories).orderBy(expenseCategories.name),
      db.select().from(schoolExpenses).orderBy(desc(schoolExpenses.expenseDate), desc(schoolExpenses.createdAt)).limit(200),
      db.select().from(otherIncome).orderBy(desc(otherIncome.receivedAt), desc(otherIncome.createdAt)).limit(200),
      db.select().from(financialAccounts).where(eq(financialAccounts.isActive, true)).orderBy(financialAccounts.name),
      db.select().from(financialTransactions).orderBy(desc(financialTransactions.transactionDate), desc(financialTransactions.createdAt)).limit(300),
    ]);
    const monthlyTotals = await db.select({
      month: sql<string>`substr(${financialTransactions.transactionDate}, 1, 7)`,
      direction: financialTransactions.direction,
      total: sql<number>`coalesce(sum(${financialTransactions.amount}), 0)`,
    }).from(financialTransactions)
      .where(eq(financialTransactions.status, "posted"))
      .groupBy(sql`substr(${financialTransactions.transactionDate}, 1, 7)`, financialTransactions.direction)
      .orderBy(desc(sql`substr(${financialTransactions.transactionDate}, 1, 7)`));
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 29);
    const dailyTotals = await db.select({
      date: financialTransactions.transactionDate,
      direction: financialTransactions.direction,
      total: sql<number>`coalesce(sum(${financialTransactions.amount}), 0)`,
    }).from(financialTransactions)
      .where(and(
        eq(financialTransactions.status, "posted"),
        gte(financialTransactions.transactionDate, fromDate.toISOString().slice(0, 10)),
      ))
      .groupBy(financialTransactions.transactionDate, financialTransactions.direction)
      .orderBy(desc(financialTransactions.transactionDate));
    return NextResponse.json({ categories, expenses, income, accounts, transactions, monthlyTotals, dailyTotals });
  } catch (error) {
    const status = error instanceof ApiAuthorizationError ? error.status : 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to load cashbook." }, { status });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const action = String(body.action ?? "");
    const session = ["void_expense", "void_income"].includes(action)
      ? await requireApiPermission(request, "finance.approve")
      : await requireApiPermission(request, "finance.manage");
    const db = await getSchoolDB();
    const settings = await ensureFinanceSettings(db, session.user.id);
    const now = nowIso();

    if (action === "create_expense_category") {
      const name = String(body.name ?? "").trim();
      if (!name) return NextResponse.json({ error: "Expense category name is required." }, { status: 400 });
      const id = randomUUID();
      await db.insert(expenseCategories).values({ id, name, isActive: true, createdAt: now, createdByUserId: session.user.id });
      await db.insert(financialAuditLogs).values({ id: randomUUID(), entityType: "expense_category", entityId: id, action: "created", details: JSON.stringify({ name }), actorUserId: session.user.id, createdAt: now });
      return NextResponse.json({ success: true, id }, { status: 201 });
    }

    if (action === "create_expense" || action === "create_income") {
      const amount = moneyToMinor(body.amount, settings.currencyScale);
      const accountId = String(body.accountId ?? "");
      const date = String(body.date ?? new Date().toISOString().slice(0, 10));
      const paymentMethod = String(body.paymentMethod ?? "cash");
      const reference = String(body.reference ?? "").trim() || null;
      if (amount <= 0 || !accountId || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
          !["cash", "bank_transfer", "mobile_money", "card", "other"].includes(paymentMethod)) {
        return NextResponse.json({ error: "Enter a valid amount, date, payment method and account." }, { status: 400 });
      }
      const account = await db.query.financialAccounts.findFirst({ where: eq(financialAccounts.id, accountId) });
      if (!account || !account.isActive) return NextResponse.json({ error: "Select an active account." }, { status: 400 });
      const id = randomUUID();
      if (action === "create_expense") {
        const categoryId = String(body.categoryId ?? "");
        const description = String(body.description ?? "").trim();
        const category = await db.query.expenseCategories.findFirst({ where: eq(expenseCategories.id, categoryId) });
        if (!category || !description) return NextResponse.json({ error: "Expense category and description are required." }, { status: 400 });
        db.transaction((tx) => {
          tx.insert(schoolExpenses).values({
            id, categoryId, description, amount, expenseDate: date, paymentMethod, accountId,
            reference, status: "posted", createdAt: now, createdByUserId: session.user.id,
            voidedAt: null, voidedByUserId: null, voidReason: null,
          }).run();
          recordCashTransaction(tx, { accountId, sourceType: "school_expense", sourceId: id, direction: "outflow", amount, transactionDate: date, paymentMethod, reference, actorUserId: session.user.id });
          auditFinance(tx, session.user.id, "school_expense", id, "recorded", { description, amount, categoryId });
        });
      } else {
        const title = String(body.title ?? "").trim();
        if (!title) return NextResponse.json({ error: "Income title is required." }, { status: 400 });
        db.transaction((tx) => {
          tx.insert(otherIncome).values({
            id, title, description: String(body.description ?? "").trim() || null, amount,
            receivedAt: date, paymentMethod, accountId, reference, status: "posted",
            createdAt: now, createdByUserId: session.user.id,
            voidedAt: null, voidedByUserId: null, voidReason: null,
          }).run();
          recordCashTransaction(tx, { accountId, sourceType: "other_income", sourceId: id, direction: "inflow", amount, transactionDate: date, paymentMethod, reference, actorUserId: session.user.id });
          auditFinance(tx, session.user.id, "other_income", id, "recorded", { title, amount });
        });
      }
      return NextResponse.json({ success: true, id }, { status: 201 });
    }

    if (action === "void_expense" || action === "void_income") {
      const entityId = String(body.id ?? "");
      const reason = String(body.reason ?? "").trim();
      if (!entityId || !reason) return NextResponse.json({ error: "Record and reversal reason are required." }, { status: 400 });
      const isExpense = action === "void_expense";
      const record = isExpense
        ? await db.query.schoolExpenses.findFirst({ where: eq(schoolExpenses.id, entityId) })
        : await db.query.otherIncome.findFirst({ where: eq(otherIncome.id, entityId) });
      if (!record || record.status !== "posted") return NextResponse.json({ error: "Only posted records can be reversed." }, { status: 404 });
      db.transaction((tx) => {
        const [cash] = tx.select().from(financialTransactions).where(and(
          eq(financialTransactions.sourceId, entityId),
          eq(financialTransactions.sourceType, isExpense ? "school_expense" : "other_income"),
        )).all();
        if (!cash) throw new Error("Original cashbook transaction is missing.");
        reverseCashTransaction(tx, cash, session.user.id, reason);
        if (isExpense) tx.update(schoolExpenses).set({ status: "void", voidedAt: now, voidedByUserId: session.user.id, voidReason: reason }).where(eq(schoolExpenses.id, entityId)).run();
        else tx.update(otherIncome).set({ status: "void", voidedAt: now, voidedByUserId: session.user.id, voidReason: reason }).where(eq(otherIncome.id, entityId)).run();
        auditFinance(tx, session.user.id, isExpense ? "school_expense" : "other_income", entityId, "reversed", { reason });
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Unsupported cashbook action." }, { status: 400 });
  } catch (error) {
    const status = error instanceof ApiAuthorizationError ? error.status : 400;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Cashbook operation failed." }, { status });
  }
}
