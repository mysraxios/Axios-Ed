import { eq, and, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import {
  financeSettings,
  financialAuditLogs,
  financialTransactions,
  payrollPayments,
} from "@/db/schema";
import type { SchoolDB } from "@/db";

export function nowIso() {
  return new Date().toISOString();
}

export function moneyToMinor(value: unknown, scale: number): number {
  const amount = typeof value === "number" ? value : Number(String(value ?? "").trim());
  if (!Number.isFinite(amount) || amount < 0) throw new Error("Enter a valid non-negative amount.");
  const factor = 10 ** scale;
  const minor = Math.round((amount + Number.EPSILON) * factor);
  if (!Number.isSafeInteger(minor)) throw new Error("Amount is outside the supported range.");
  return minor;
}

export async function ensureFinanceSettings(db: SchoolDB, actorUserId: string) {
  let [settings] = await db.select().from(financeSettings).where(eq(financeSettings.id, "default")).limit(1);
  if (!settings) {
    const now = nowIso();
    await db.insert(financeSettings).values({
      id: "default",
      currencyCode: "SDG",
      currencyScale: 2,
      invoicePrefix: "INV",
      receiptPrefix: "RCT",
      updatedAt: now,
      updatedByUserId: actorUserId,
    }).onConflictDoNothing();
    [settings] = await db.select().from(financeSettings).where(eq(financeSettings.id, "default")).limit(1);
  }
  if (!settings) throw new Error("Finance settings could not be initialized.");
  return settings;
}

export function auditFinance(tx: Pick<SchoolDB, "insert">, actorUserId: string, entityType: string, entityId: string, action: string, details?: unknown) {
  tx.insert(financialAuditLogs).values({
    id: randomUUID(),
    entityType,
    entityId,
    action,
    details: details === undefined ? null : JSON.stringify(details),
    actorUserId,
    createdAt: nowIso(),
  }).run();
}

export function recordCashTransaction(tx: Pick<SchoolDB, "insert">, input: {
  accountId: string;
  sourceType: string;
  sourceId: string;
  direction: string;
  amount: number;
  transactionDate: string;
  paymentMethod: string;
  reference?: string | null;
  actorUserId: string;
}) {
  tx.insert(financialTransactions).values({
    id: randomUUID(),
    accountId: input.accountId,
    sourceType: input.sourceType,
    sourceId: input.sourceId,
    direction: input.direction,
    amount: input.amount,
    transactionDate: input.transactionDate,
    paymentMethod: input.paymentMethod,
    reference: input.reference ?? null,
    status: "posted",
    reversalOfId: null,
    createdAt: nowIso(),
    createdByUserId: input.actorUserId,
  }).run();
}

type CashTransaction = {
  id: string;
  status: string;
  accountId: string;
  direction: string;
  amount: number;
  paymentMethod: string;
};

export function reverseCashTransaction(tx: Pick<SchoolDB, "update" | "insert">, original: CashTransaction, actorUserId: string, reason: string) {
  if (!original || original.status !== "posted") throw new Error("Only a posted transaction can be reversed.");
  const now = nowIso();
  tx.update(financialTransactions)
    .set({ status: "reversed" })
    .where(eq(financialTransactions.id, original.id))
    .run();
  tx.insert(financialTransactions).values({
    id: randomUUID(),
    accountId: original.accountId,
    sourceType: "reversal",
    sourceId: original.id,
    direction: original.direction === "inflow" ? "outflow" : "inflow",
    amount: original.amount,
    transactionDate: now.slice(0, 10),
    paymentMethod: original.paymentMethod,
    reference: reason,
    status: "posted",
    reversalOfId: original.id,
    createdAt: now,
    createdByUserId: actorUserId,
  }).run();
}

export async function payrollPaidAmount(db: SchoolDB, payrollItemId: string): Promise<number> {
  const [row] = await db.select({
    paid: sql<number>`coalesce(sum(${payrollPayments.amount}), 0)`,
  }).from(payrollPayments)
    .where(and(
      eq(payrollPayments.payrollItemId, payrollItemId),
      eq(payrollPayments.status, "posted"),
    ));
  return Number(row?.paid ?? 0);
}
