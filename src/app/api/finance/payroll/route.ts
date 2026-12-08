import { NextResponse } from "next/server";
import { and, desc, eq, inArray, lte, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { requireApiPermission, ApiAuthorizationError } from "@/auth/api-authorization";
import { getSchoolDB } from "@/db";
import { centralDb } from "@/db/central";
import { user as centralUser } from "@/db/centeral-schema";
import {
  staffProfiles, staffSalaryStructures, staffSalaryComponents, payrollPeriods,
  payrollItems, payrollPayments, payrollItemAdjustments, staffAdvances, staffAdvanceRepayments,
  financialAccounts, financialTransactions, financialAuditLogs,
} from "@/db/schema";
import {
  ensureFinanceSettings, moneyToMinor, nowIso, auditFinance,
  recordCashTransaction, reverseCashTransaction, payrollPaidAmount,
} from "@/lib/finance-server";

export async function GET(request: Request) {
  try {
    const session = await requireApiPermission(request, "finance.read");
    const db = await getSchoolDB();
    const settings = await ensureFinanceSettings(db, session.user.id);
    const profiles = await db.select().from(staffProfiles).orderBy(staffProfiles.employeeId);
    const userIds = profiles.map((profile) => profile.userId);
    const users = userIds.length ? await centralDb.select({
      id: centralUser.id, name: centralUser.name, email: centralUser.email,
    }).from(centralUser).where(and(
      eq(centralUser.schoolId, session.user.schoolId),
      inArray(centralUser.id, userIds),
    )) : [];
    const userMap = new Map(users.map((item) => [item.id, item] as const));
    const staff = profiles.map((profile) => ({
      userId: profile.userId,
      employeeId: profile.employeeId,
      position: profile.position,
      departmentId: profile.departmentId,
      name: userMap.get(profile.userId)?.name ?? "Staff member",
      email: userMap.get(profile.userId)?.email ?? "",
    }));
    const structures = await db.select().from(staffSalaryStructures).orderBy(desc(staffSalaryStructures.effectiveFrom));
    const components = await db.select().from(staffSalaryComponents);
    const periods = await db.select().from(payrollPeriods).orderBy(desc(payrollPeriods.periodYear), desc(payrollPeriods.periodMonth));
    const items = await db.select().from(payrollItems).orderBy(desc(payrollItems.createdAt));
    const payments = await db.select().from(payrollPayments).where(eq(payrollPayments.status, "posted"));
    const adjustments = await db.select().from(payrollItemAdjustments);
    const advances = await db.select().from(staffAdvances).where(eq(staffAdvances.status, "open"));
    const repayments = await db.select().from(staffAdvanceRepayments);
    const advanceRows = advances.map((advance) => ({
      ...advance,
      repaid: repayments.filter((repayment) => repayment.advanceId === advance.id).reduce((sum, repayment) => sum + repayment.amount, 0),
    })).map((advance) => ({ ...advance, balance: Math.max(0, advance.amount - advance.repaid) }));
    return NextResponse.json({
      settings, staff, structures: structures.map((structure) => ({
        ...structure, components: components.filter((component) => component.salaryStructureId === structure.id),
      })),
      periods: periods.map((period) => ({
        ...period,
        items: items.filter((item) => item.periodId === period.id).map((item) => ({
          ...item,
          staffName: userMap.get(item.staffUserId)?.name ?? "Staff member",
          paid: payments.filter((payment) => payment.payrollItemId === item.id).reduce((sum, payment) => sum + payment.amount, 0),
          adjustments: adjustments.filter((adjustment) => adjustment.payrollItemId === item.id),
        })),
      })),
      advances: advanceRows,
    });
  } catch (error) {
    const status = error instanceof ApiAuthorizationError ? error.status : 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to load payroll." }, { status });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const action = String(body.action ?? "");
    const privilegedActions = ["approve_period", "close_period", "void_salary_payment", "void_advance"];
    const settingsActions = ["save_salary_structure"];
    const permission = privilegedActions.includes(action) ? "finance.approve" : settingsActions.includes(action) ? "finance.settings" : "finance.manage";
    const session = await requireApiPermission(request, permission);
    const db = await getSchoolDB();
    const settings = await ensureFinanceSettings(db, session.user.id);
    const now = nowIso();

    if (action === "save_salary_structure") {
      const staffUserId = String(body.staffUserId ?? "");
      const effectiveFrom = String(body.effectiveFrom ?? "").trim();
      const basicSalary = moneyToMinor(body.basicSalary, settings.currencyScale);
      const componentsInput = Array.isArray(body.components) ? body.components as Array<Record<string, unknown>> : [];
      if (!staffUserId || !/^\d{4}-\d{2}-\d{2}$/.test(effectiveFrom)) return NextResponse.json({ error: "Select a staff member and effective date." }, { status: 400 });
      const profile = await db.query.staffProfiles.findFirst({ where: eq(staffProfiles.userId, staffUserId) });
      if (!profile) return NextResponse.json({ error: "Staff profile not found." }, { status: 404 });
      const normalized = componentsInput.map((component) => ({
        componentType: String(component.componentType ?? ""),
        name: String(component.name ?? "").trim(),
        amount: moneyToMinor(component.amount, settings.currencyScale),
      }));
      if (normalized.some((item) => !["allowance", "deduction"].includes(item.componentType) || !item.name)) return NextResponse.json({ error: "Salary components need a name and allowance/deduction type." }, { status: 400 });
      const id = randomUUID();
      db.transaction((tx) => {
        const prior = tx.select().from(staffSalaryStructures)
          .where(and(eq(staffSalaryStructures.staffUserId, staffUserId), eq(staffSalaryStructures.isActive, true))).all();
        for (const old of prior) {
          if (old.effectiveFrom >= effectiveFrom) throw new Error("A salary structure already exists on or after this effective date.");
          const previousDay = new Date(`${effectiveFrom}T00:00:00Z`);
          previousDay.setDate(previousDay.getDate() - 1);
          tx.update(staffSalaryStructures).set({
            effectiveTo: previousDay.toISOString().slice(0, 10), isActive: false,
          }).where(eq(staffSalaryStructures.id, old.id)).run();
        }
        tx.insert(staffSalaryStructures).values({
          id, staffUserId, effectiveFrom, effectiveTo: null, basicSalary,
          currencyCode: settings.currencyCode, isActive: true,
          notes: String(body.notes ?? "").trim() || null,
          createdAt: now, createdByUserId: session.user.id,
        }).run();
        for (const component of normalized) tx.insert(staffSalaryComponents).values({
          id: randomUUID(), salaryStructureId: id, ...component,
        }).run();
        auditFinance(tx, session.user.id, "salary_structure", id, "created", { staffUserId, effectiveFrom, basicSalary });
      });
      return NextResponse.json({ success: true, id }, { status: 201 });
    }

    if (action === "generate_period") {
      const year = Number(body.year);
      const month = Number(body.month);
      if (!Number.isInteger(year) || year < 2000 || year > 2200 || !Number.isInteger(month) || month < 1 || month > 12) {
        return NextResponse.json({ error: "Select a valid payroll month." }, { status: 400 });
      }
      const existing = await db.query.payrollPeriods.findFirst({ where: and(eq(payrollPeriods.periodYear, year), eq(payrollPeriods.periodMonth, month)) });
      if (existing) return NextResponse.json({ error: "Payroll period already exists. Open it instead of generating a duplicate." }, { status: 409 });
      const periodStart = `${year}-${String(month).padStart(2, "0")}-01`;
      const periodEnd = `${year}-${String(month).padStart(2, "0")}-${new Date(year, month, 0).getDate()}`;
      const profiles = await db.select().from(staffProfiles);
      const structures = await db.select().from(staffSalaryStructures).where(lte(staffSalaryStructures.effectiveFrom, periodEnd));
      const componentRows = await db.select().from(staffSalaryComponents);
      const periodId = randomUUID();
      db.transaction((tx) => {
        tx.insert(payrollPeriods).values({
          id: periodId, periodYear: year, periodMonth: month, status: "draft",
          createdAt: now, createdByUserId: session.user.id,
          approvedAt: null, approvedByUserId: null, closedAt: null, closedByUserId: null,
        }).run();
        for (const profile of profiles) {
          const applicable = structures.filter((structure) =>
            structure.staffUserId === profile.userId &&
            (!structure.effectiveTo || structure.effectiveTo >= periodStart),
          ).sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))[0];
          if (!applicable) continue;
          const parts = componentRows.filter((component) => component.salaryStructureId === applicable.id);
          const allowances = parts.filter((part) => part.componentType === "allowance").reduce((sum, part) => sum + part.amount, 0);
          const deductions = parts.filter((part) => part.componentType === "deduction").reduce((sum, part) => sum + part.amount, 0);
          const net = Math.max(0, applicable.basicSalary + allowances - deductions);
          tx.insert(payrollItems).values({
            id: randomUUID(), periodId, staffUserId: profile.userId,
            basicSalary: applicable.basicSalary, allowancesTotal: allowances,
            deductionsTotal: deductions, advanceDeduction: 0, netSalary: net,
            currencyCode: applicable.currencyCode, componentsSnapshot: JSON.stringify(parts),
            status: "draft", createdAt: now,
          }).run();
        }
        auditFinance(tx, session.user.id, "payroll_period", periodId, "generated", { year, month, staffCount: profiles.length });
      });
      return NextResponse.json({ success: true, periodId }, { status: 201 });
    }

    if (action === "set_advance_deduction") {
      const payrollItemId = String(body.payrollItemId ?? "");
      const advanceId = String(body.advanceId ?? "");
      const amount = moneyToMinor(body.amount, settings.currencyScale);
      const item = await db.query.payrollItems.findFirst({ where: eq(payrollItems.id, payrollItemId) });
      if (!item || item.status !== "draft" || amount <= 0) return NextResponse.json({ error: "A draft payroll item and positive deduction are required." }, { status: 400 });
      const [period] = await db.select().from(payrollPeriods).where(eq(payrollPeriods.id, item.periodId)).limit(1);
      if (!period || period.status !== "draft") return NextResponse.json({ error: "Advance deductions can only be applied before payroll approval." }, { status: 409 });
      const advance = await db.query.staffAdvances.findFirst({ where: and(eq(staffAdvances.id, advanceId), eq(staffAdvances.staffUserId, item.staffUserId), eq(staffAdvances.status, "open")) });
      if (!advance) return NextResponse.json({ error: "Open advance for this staff member not found." }, { status: 404 });
      const priorRepayments = await db.select({ amount: sql<number>`coalesce(sum(${staffAdvanceRepayments.amount}),0)` }).from(staffAdvanceRepayments).where(eq(staffAdvanceRepayments.advanceId, advanceId));
      const alreadyRepaid = Number(priorRepayments[0]?.amount ?? 0);
      const remaining = advance.amount - alreadyRepaid;
      if (amount > remaining || item.advanceDeduction + amount > item.basicSalary + item.allowancesTotal - item.deductionsTotal) return NextResponse.json({ error: "Deduction exceeds the outstanding advance or net salary." }, { status: 400 });
      db.transaction((tx) => {
        tx.insert(staffAdvanceRepayments).values({ id: randomUUID(), advanceId, payrollItemId, amount, createdAt: now }).run();
        tx.update(payrollItems).set({
          advanceDeduction: item.advanceDeduction + amount,
          netSalary: item.netSalary - amount,
        }).where(eq(payrollItems.id, payrollItemId)).run();
        if (alreadyRepaid + amount >= advance.amount) tx.update(staffAdvances).set({ status: "settled" }).where(eq(staffAdvances.id, advanceId)).run();
        auditFinance(tx, session.user.id, "staff_advance", advanceId, "repayment_scheduled", { payrollItemId, amount });
      });
      return NextResponse.json({ success: true });
    }

    if (action === "add_adjustment") {
      const payrollItemId = String(body.payrollItemId ?? "");
      const adjustmentType = String(body.adjustmentType ?? "");
      const description = String(body.description ?? "").trim();
      const amount = moneyToMinor(body.amount, settings.currencyScale);
      const item = await db.query.payrollItems.findFirst({ where: eq(payrollItems.id, payrollItemId) });
      if (!item || item.status !== "draft" || !["allowance", "deduction"].includes(adjustmentType) || !description || amount <= 0) {
        return NextResponse.json({ error: "A draft payroll item, adjustment type, description and positive amount are required." }, { status: 400 });
      }
      const [period] = await db.select().from(payrollPeriods).where(eq(payrollPeriods.id, item.periodId)).limit(1);
      if (!period || period.status !== "draft") return NextResponse.json({ error: "Adjustments can only be added before payroll approval." }, { status: 409 });
      if (adjustmentType === "deduction" && amount > item.netSalary) return NextResponse.json({ error: "Deduction cannot exceed the remaining net salary." }, { status: 400 });
      db.transaction((tx) => {
        tx.insert(payrollItemAdjustments).values({
          id: randomUUID(), payrollItemId, adjustmentType, description, amount,
          createdAt: now, createdByUserId: session.user.id,
        }).run();
        tx.update(payrollItems).set(adjustmentType === "allowance" ? {
          allowancesTotal: item.allowancesTotal + amount,
          netSalary: item.netSalary + amount,
        } : {
          deductionsTotal: item.deductionsTotal + amount,
          netSalary: item.netSalary - amount,
        }).where(eq(payrollItems.id, payrollItemId)).run();
        auditFinance(tx, session.user.id, "payroll_item", payrollItemId, "adjustment_added", { adjustmentType, description, amount });
      });
      return NextResponse.json({ success: true });
    }

    if (action === "approve_period") {
      const periodId = String(body.periodId ?? "");
      const period = await db.query.payrollPeriods.findFirst({ where: eq(payrollPeriods.id, periodId) });
      if (!period || period.status !== "draft") return NextResponse.json({ error: "Only a draft payroll period can be approved." }, { status: 409 });
      const nowApproved = nowIso();
      db.transaction((tx) => {
        tx.update(payrollPeriods).set({ status: "approved", approvedAt: nowApproved, approvedByUserId: session.user.id }).where(eq(payrollPeriods.id, periodId)).run();
        tx.update(payrollItems).set({ status: "approved" }).where(eq(payrollItems.periodId, periodId)).run();
        auditFinance(tx, session.user.id, "payroll_period", periodId, "approved");
      });
      return NextResponse.json({ success: true });
    }

    if (action === "pay_salary") {
      const payrollItemId = String(body.payrollItemId ?? "");
      const accountId = String(body.accountId ?? "");
      const paymentMethod = String(body.paymentMethod ?? "cash");
      const paidAt = String(body.paidAt ?? new Date().toISOString().slice(0, 10));
      const amount = moneyToMinor(body.amount, settings.currencyScale);
      const item = await db.query.payrollItems.findFirst({ where: eq(payrollItems.id, payrollItemId) });
      if (!item || item.status !== "approved" || amount <= 0 || !accountId) return NextResponse.json({ error: "Approved payroll item, account and positive payment are required." }, { status: 400 });
      const account = await db.query.financialAccounts.findFirst({ where: eq(financialAccounts.id, accountId) });
      if (!account || !account.isActive) return NextResponse.json({ error: "Select an active account." }, { status: 400 });
      const itemPeriod = await db.query.payrollPeriods.findFirst({ where: eq(payrollPeriods.id, item.periodId) });
      if (!itemPeriod || itemPeriod.status !== "approved") return NextResponse.json({ error: "Salary payments are allowed only in an approved, open payroll period." }, { status: 409 });
      const paymentId = randomUUID();
      const receiptNumber = `${settings.receiptPrefix}-${paidAt.replaceAll("-", "")}-${randomUUID().slice(0, 8).toUpperCase()}`;
      const externalReference = String(body.reference ?? "").trim();
      const paymentReference = externalReference ? `${receiptNumber} · ${externalReference}` : receiptNumber;
      db.transaction((tx) => {
        const [paidRow] = tx.select({ paid: sql<number>`coalesce(sum(${payrollPayments.amount}),0)` })
          .from(payrollPayments)
          .where(and(eq(payrollPayments.payrollItemId, payrollItemId), eq(payrollPayments.status, "posted")))
          .all();
        const paid = Number(paidRow?.paid ?? 0);
        if (amount > item.netSalary - paid) throw new Error("Payment exceeds the remaining salary due.");
        tx.insert(payrollPayments).values({
          id: paymentId, payrollItemId, amount, paidAt, paymentMethod, accountId,
          reference: paymentReference, status: "posted",
          createdAt: now, createdByUserId: session.user.id,
          voidedAt: null, voidedByUserId: null, voidReason: null,
        }).run();
        recordCashTransaction(tx, {
          accountId, sourceType: "payroll_payment", sourceId: paymentId, direction: "outflow",
          amount, transactionDate: paidAt, paymentMethod, reference: paymentReference,
          actorUserId: session.user.id,
        });
        auditFinance(tx, session.user.id, "payroll_payment", paymentId, "paid", { payrollItemId, amount, receiptNumber, externalReference: externalReference || null });
      });
      return NextResponse.json({ success: true, paymentId, receiptNumber }, { status: 201 });
    }

    if (action === "create_advance") {
      const staffUserId = String(body.staffUserId ?? "");
      const accountId = String(body.accountId ?? "");
      const amount = moneyToMinor(body.amount, settings.currencyScale);
      const issuedAt = String(body.issuedAt ?? new Date().toISOString().slice(0, 10));
      if (!staffUserId || !accountId || amount <= 0) return NextResponse.json({ error: "Staff member, account and positive advance amount are required." }, { status: 400 });
      const profile = await db.query.staffProfiles.findFirst({ where: eq(staffProfiles.userId, staffUserId) });
      const account = await db.query.financialAccounts.findFirst({ where: eq(financialAccounts.id, accountId) });
      if (!profile || !account || !account.isActive) return NextResponse.json({ error: "Staff member or active account not found." }, { status: 404 });
      const id = randomUUID();
      db.transaction((tx) => {
        tx.insert(staffAdvances).values({
          id, staffUserId, amount, issuedAt, purpose: String(body.purpose ?? "").trim() || null,
          accountId, status: "open", createdAt: now, createdByUserId: session.user.id,
        }).run();
        recordCashTransaction(tx, {
          accountId, sourceType: "staff_advance", sourceId: id, direction: "outflow",
          amount, transactionDate: issuedAt, paymentMethod: String(body.paymentMethod ?? "cash"),
          reference: "Staff advance", actorUserId: session.user.id,
        });
        auditFinance(tx, session.user.id, "staff_advance", id, "issued", { staffUserId, amount });
      });
      return NextResponse.json({ success: true, id }, { status: 201 });
    }

    if (action === "close_period") {
      const periodId = String(body.periodId ?? "");
      const period = await db.query.payrollPeriods.findFirst({ where: eq(payrollPeriods.id, periodId) });
      if (!period || period.status !== "approved") return NextResponse.json({ error: "Only an approved payroll period can be closed." }, { status: 409 });
      const items = await db.select().from(payrollItems).where(eq(payrollItems.periodId, periodId));
      const paidAmounts = await Promise.all(items.map((item) => payrollPaidAmount(db, item.id)));
      if (items.some((item, index) => paidAmounts[index] < item.netSalary)) return NextResponse.json({ error: "All payroll items must be fully paid before closing the period." }, { status: 409 });
      await db.update(payrollPeriods).set({ status: "closed", closedAt: now, closedByUserId: session.user.id }).where(eq(payrollPeriods.id, periodId));
      await db.insert(financialAuditLogs).values({ id: randomUUID(), entityType: "payroll_period", entityId: periodId, action: "closed", details: null, actorUserId: session.user.id, createdAt: now });
      return NextResponse.json({ success: true });
    }

    if (action === "void_advance") {
      const advanceId = String(body.advanceId ?? "");
      const reason = String(body.reason ?? "").trim();
      const advance = await db.query.staffAdvances.findFirst({ where: eq(staffAdvances.id, advanceId) });
      if (!advance || advance.status !== "open" || !reason) return NextResponse.json({ error: "Open advance and reversal reason are required." }, { status: 400 });
      const [repayment] = await db.select({ amount: sql<number>`coalesce(sum(${staffAdvanceRepayments.amount}),0)` }).from(staffAdvanceRepayments).where(eq(staffAdvanceRepayments.advanceId, advanceId));
      if (Number(repayment?.amount ?? 0) > 0) return NextResponse.json({ error: "An advance with payroll repayments cannot be voided." }, { status: 409 });
      db.transaction((tx) => {
        const [cash] = tx.select().from(financialTransactions).where(and(eq(financialTransactions.sourceType, "staff_advance"), eq(financialTransactions.sourceId, advanceId))).all();
        if (!cash) throw new Error("Original advance cashbook transaction missing.");
        reverseCashTransaction(tx, cash, session.user.id, reason);
        tx.update(staffAdvances).set({ status: "void" }).where(eq(staffAdvances.id, advanceId)).run();
        auditFinance(tx, session.user.id, "staff_advance", advanceId, "reversed", { reason });
      });
      return NextResponse.json({ success: true });
    }

    if (action === "void_salary_payment") {
      const paymentId = String(body.paymentId ?? "");
      const reason = String(body.reason ?? "").trim();
      const payment = await db.query.payrollPayments.findFirst({ where: eq(payrollPayments.id, paymentId) });
      if (!payment || payment.status !== "posted" || !reason) return NextResponse.json({ error: "Posted salary payment and reversal reason are required." }, { status: 400 });
      const payrollItem = await db.query.payrollItems.findFirst({ where: eq(payrollItems.id, payment.payrollItemId) });
      const payrollPeriod = payrollItem ? await db.query.payrollPeriods.findFirst({ where: eq(payrollPeriods.id, payrollItem.periodId) }) : null;
      if (payrollPeriod?.status === "closed") return NextResponse.json({ error: "A closed payroll period cannot be changed. Ask the principal to reopen it through an audited adjustment process." }, { status: 409 });
      db.transaction((tx) => {
        const [cash] = tx.select().from(financialTransactions).where(and(eq(financialTransactions.sourceType, "payroll_payment"), eq(financialTransactions.sourceId, paymentId))).all();
        if (!cash) throw new Error("Original cashbook transaction missing.");
        reverseCashTransaction(tx, cash, session.user.id, reason);
        tx.update(payrollPayments).set({ status: "void", voidedAt: now, voidedByUserId: session.user.id, voidReason: reason }).where(eq(payrollPayments.id, paymentId)).run();
        auditFinance(tx, session.user.id, "payroll_payment", paymentId, "reversed", { reason });
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Unsupported payroll action." }, { status: 400 });
  } catch (error) {
    const status = error instanceof ApiAuthorizationError ? error.status : 400;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Payroll operation failed." }, { status });
  }
}
