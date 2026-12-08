import { NextResponse } from "next/server";
import { and, desc, eq, sql } from "drizzle-orm";import { requireApiPermission, ApiAuthorizationError } from "@/auth/api-authorization";
import { getSchoolDB } from "@/db";
import { financialAccounts, financialTransactions,
  studentInvoices, paymentAllocations, studentPayments,
  payrollItems, payrollPeriods, payrollPayments, schoolExpenses, otherIncome,
} from "@/db/schema";
import { ensureFinanceSettings } from "@/lib/finance-server";

export async function GET(request: Request) {
  try {
    const session = await requireApiPermission(request, "finance.read");
    const db = await getSchoolDB();
    const settings = await ensureFinanceSettings(db, session.user.id);

    const [cashTotals] = await db.select({
      inflow: sql<number>`coalesce(sum(case when ${financialTransactions.direction} = 'inflow' then ${financialTransactions.amount} else 0 end), 0)`,
      outflow: sql<number>`coalesce(sum(case when ${financialTransactions.direction} = 'outflow' then ${financialTransactions.amount} else 0 end), 0)`,
    }).from(financialTransactions).where(eq(financialTransactions.status, "posted"));

    const [feeTotals] = await db.select({
      collected: sql<number>`coalesce(sum(${studentPayments.amount}), 0)`,
    }).from(studentPayments).where(eq(studentPayments.status, "posted"));

    const invoices = await db.select({
      id: studentInvoices.id,
      total: studentInvoices.total,
    }).from(studentInvoices).where(eq(studentInvoices.status, "issued"));

    const paidRows = await db.select({
      invoiceId: paymentAllocations.invoiceId,
      paid: sql<number>`coalesce(sum(${paymentAllocations.amount}), 0)`,
    }).from(paymentAllocations)
      .innerJoin(studentPayments, eq(paymentAllocations.paymentId, studentPayments.id))
      .where(eq(studentPayments.status, "posted"))
      .groupBy(paymentAllocations.invoiceId);
    const paidByInvoice = new Map(paidRows.map((row) => [row.invoiceId, Number(row.paid)] as const));
    const outstanding = invoices.reduce((total, invoice) => total + Math.max(0, invoice.total - (paidByInvoice.get(invoice.id) ?? 0)), 0);

    const approvedItems = await db.select({
      id: payrollItems.id,
      netSalary: payrollItems.netSalary,
    }).from(payrollItems)
      .innerJoin(payrollPeriods, eq(payrollItems.periodId, payrollPeriods.id))
      .where(sql`${payrollPeriods.status} IN ('approved','closed')`);
    const payrollPaidRows = await db.select({
      itemId: payrollPayments.payrollItemId,
      paid: sql<number>`coalesce(sum(${payrollPayments.amount}), 0)`,
    }).from(payrollPayments).where(eq(payrollPayments.status, "posted")).groupBy(payrollPayments.payrollItemId);
    const paidByPayroll = new Map(payrollPaidRows.map((row) => [row.itemId, Number(row.paid)] as const));
    const salariesDue = approvedItems.reduce((total, item) => total + Math.max(0, item.netSalary - (paidByPayroll.get(item.id) ?? 0)), 0);

    const [expenseTotals] = await db.select({
      expenses: sql<number>`coalesce(sum(${schoolExpenses.amount}), 0)`,
    }).from(schoolExpenses).where(eq(schoolExpenses.status, "posted"));
    const [incomeTotals] = await db.select({
      otherIncome: sql<number>`coalesce(sum(${otherIncome.amount}), 0)`,
    }).from(otherIncome).where(eq(otherIncome.status, "posted"));
    const salariesPaid = payrollPaidRows.reduce((total, row) => total + Number(row.paid), 0);

    const accounts = await db.select().from(financialAccounts).orderBy(financialAccounts.name);
    const accountRows = await Promise.all(accounts.map(async (account) => {
      const [totals] = await db.select({
        inflow: sql<number>`coalesce(sum(case when ${financialTransactions.direction} = 'inflow' then ${financialTransactions.amount} else 0 end), 0)`,
        outflow: sql<number>`coalesce(sum(case when ${financialTransactions.direction} = 'outflow' then ${financialTransactions.amount} else 0 end), 0)`,
      }).from(financialTransactions).where(and(
        eq(financialTransactions.accountId, account.id),
        eq(financialTransactions.status, "posted"),
      ));
      return { ...account, balance: account.openingBalance + Number(totals?.inflow ?? 0) - Number(totals?.outflow ?? 0) };
    }));

    const recentTransactions = await db.select().from(financialTransactions)
      .orderBy(desc(financialTransactions.transactionDate), desc(financialTransactions.createdAt))
      .limit(12);

    return NextResponse.json({
      settings,
      summary: {
        feesCollected: Number(feeTotals?.collected ?? 0),
        feesOutstanding: outstanding,
        salariesDue,
        salariesPaid,
        otherIncome: Number(incomeTotals?.otherIncome ?? 0),
        expenses: Number(expenseTotals?.expenses ?? 0),
        cashIn: Number(cashTotals?.inflow ?? 0),
        cashOut: Number(cashTotals?.outflow ?? 0),
        netCashMovement: Number(cashTotals?.inflow ?? 0) - Number(cashTotals?.outflow ?? 0),
      },
      accounts: accountRows,
      recentTransactions,
    });
  } catch (error) {
    const status = error instanceof ApiAuthorizationError ? error.status : 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to load finance overview." }, { status });
  }
}
