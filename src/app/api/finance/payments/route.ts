import { NextResponse } from "next/server";
import { and, desc, eq, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { requireApiPermission, ApiAuthorizationError } from "@/auth/api-authorization";
import { getSchoolDB } from "@/db";
import {
  studentPayments, paymentAllocations, studentInvoices, studentEnrollments, students,
  financialAccounts, financialTransactions,
} from "@/db/schema";
import {
  ensureFinanceSettings, moneyToMinor, nowIso, auditFinance,
  recordCashTransaction, reverseCashTransaction,
} from "@/lib/finance-server";

export async function GET(request: Request) {
  try {
    const session = await requireApiPermission(request, "finance.read");
    const db = await getSchoolDB();
    const payments = await db.select({
      id: studentPayments.id,
      receiptNumber: studentPayments.receiptNumber,
      enrollmentId: studentPayments.enrollmentId,
      amount: studentPayments.amount,
      paidAt: studentPayments.paidAt,
      paymentMethod: studentPayments.paymentMethod,
      accountId: studentPayments.accountId,
      accountName: financialAccounts.name,
      reference: studentPayments.reference,
      status: studentPayments.status,
      studentName: sql<string>`trim(${students.firstName} || ' ' || ${students.middleName} || ' ' || ${students.lastName})`,
      admissionNumber: students.admissionNumber,
    }).from(studentPayments)
      .innerJoin(studentEnrollments, eq(studentPayments.enrollmentId, studentEnrollments.id))
      .innerJoin(students, eq(studentEnrollments.studentId, students.id))
      .innerJoin(financialAccounts, eq(studentPayments.accountId, financialAccounts.id))
      .orderBy(desc(studentPayments.paidAt), desc(studentPayments.createdAt))
      .limit(200);
    return NextResponse.json({ payments });
  } catch (error) {
    const status = error instanceof ApiAuthorizationError ? error.status : 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to load payments." }, { status });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const action = String(body.action ?? "receive_payment");
    const session = action === "void_payment"
      ? await requireApiPermission(request, "finance.approve")
      : await requireApiPermission(request, "finance.manage");
    const db = await getSchoolDB();

    if (action === "void_payment") {
      const paymentId = String(body.paymentId ?? "");
      const reason = String(body.reason ?? "").trim();
      if (!paymentId || !reason) return NextResponse.json({ error: "Payment and reversal reason are required." }, { status: 400 });
      const payment = await db.query.studentPayments.findFirst({ where: eq(studentPayments.id, paymentId) });
      if (!payment || payment.status !== "posted") return NextResponse.json({ error: "Payment is not available to reverse." }, { status: 404 });
      const now = nowIso();
      db.transaction((tx) => {
        const [cash] = tx.select().from(financialTransactions).where(and(
          eq(financialTransactions.sourceType, "student_payment"),
          eq(financialTransactions.sourceId, paymentId),
        )).all();
        if (!cash) throw new Error("The original cashbook transaction is missing; payment cannot be safely reversed.");
        reverseCashTransaction(tx, cash, session.user.id, reason);
        tx.update(studentPayments).set({ status: "void", voidedAt: now, voidedByUserId: session.user.id, voidReason: reason }).where(eq(studentPayments.id, paymentId)).run();
        auditFinance(tx, session.user.id, "student_payment", paymentId, "reversed", { reason, receiptNumber: payment.receiptNumber });
      });
      return NextResponse.json({ success: true });
    }

    const invoiceId = String(body.invoiceId ?? "");
    const accountId = String(body.accountId ?? "");
    const paymentMethod = String(body.paymentMethod ?? "cash");
    const paidAt = String(body.paidAt ?? new Date().toISOString().slice(0, 10));
    const settings = await ensureFinanceSettings(db, session.user.id);
    const amount = moneyToMinor(body.amount, settings.currencyScale);
    if (!invoiceId || !accountId || amount <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(paidAt) ||
        !["cash", "bank_transfer", "mobile_money", "card", "other"].includes(paymentMethod)) {
      return NextResponse.json({ error: "Enter a valid invoice, amount, date, payment method and account." }, { status: 400 });
    }
    const invoice = await db.query.studentInvoices.findFirst({ where: eq(studentInvoices.id, invoiceId) });
    if (!invoice || invoice.status !== "issued") return NextResponse.json({ error: "Only issued invoices can receive payments." }, { status: 404 });
    const account = await db.query.financialAccounts.findFirst({ where: eq(financialAccounts.id, accountId) });
    if (!account || !account.isActive) return NextResponse.json({ error: "Select an active cash or bank account." }, { status: 400 });

    const id = randomUUID();
    const now = nowIso();
    const receiptNumber = `${settings.receiptPrefix}-${now.slice(0, 10).replaceAll("-", "")}-${id.slice(0, 8).toUpperCase()}`;
    db.transaction((tx) => {
      const [currentInvoice] = tx.select().from(studentInvoices).where(eq(studentInvoices.id, invoiceId)).all();
      if (!currentInvoice || currentInvoice.status !== "issued") throw new Error("Invoice is no longer available for payment.");
      const [paidRow] = tx.select({
        paid: sql<number>`coalesce(sum(${paymentAllocations.amount}), 0)`,
      }).from(paymentAllocations)
        .innerJoin(studentPayments, eq(paymentAllocations.paymentId, studentPayments.id))
        .where(and(eq(paymentAllocations.invoiceId, invoiceId), eq(studentPayments.status, "posted")))
        .all();
      const paid = Number(paidRow?.paid ?? 0);
      const balance = currentInvoice.total - paid;
      if (amount > balance) throw new Error(`Payment exceeds the outstanding balance of ${balance / (10 ** settings.currencyScale)}.`);
      tx.insert(studentPayments).values({
        id, receiptNumber, enrollmentId: invoice.enrollmentId, amount, paidAt,
        paymentMethod, accountId, reference: String(body.reference ?? "").trim() || null,
        status: "posted", notes: String(body.notes ?? "").trim() || null,
        createdAt: now, createdByUserId: session.user.id,
        voidedAt: null, voidedByUserId: null, voidReason: null,
      }).run();
      tx.insert(paymentAllocations).values({ id: randomUUID(), paymentId: id, invoiceId, amount }).run();
      recordCashTransaction(tx, {
        accountId, sourceType: "student_payment", sourceId: id, direction: "inflow",
        amount, transactionDate: paidAt, paymentMethod,
        reference: receiptNumber, actorUserId: session.user.id,
      });
      auditFinance(tx, session.user.id, "student_payment", id, "received", { receiptNumber, invoiceId, amount });
    });
    return NextResponse.json({ success: true, paymentId: id, receiptNumber, amount }, { status: 201 });
  } catch (error) {
    const status = error instanceof ApiAuthorizationError ? error.status : 400;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to process payment." }, { status });
  }
}
