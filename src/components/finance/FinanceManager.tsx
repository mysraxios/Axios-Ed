"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Banknote, Receipt } from "lucide-react";
import { financeUiTranslations } from "@/lib/i18n/translations";

type Tab = "overview" | "fees" | "payroll" | "cashbook" | "settings";
type FinanceMode = "simple" | "advanced";
type Props = { initialTab: Tab; locale: "en" | "ar" | "fr"; canApprove: boolean };
type Account = { id: string; name: string; accountType: string; openingBalance: number; balance?: number; isActive: boolean };
type Settings = { currencyCode: string; currencyScale: number; invoicePrefix: string; receiptPrefix: string };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyRecord = Record<string, any>;

const inputClass = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-blue-950";
const buttonClass = "inline-flex min-h-10 items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButton = "inline-flex min-h-9 items-center justify-center rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800";
const cardClass = "rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const labelClass = "block text-sm font-medium text-slate-700 dark:text-slate-300";
const today = () => new Date().toISOString().slice(0, 10);
function ft(locale: "en" | "ar" | "fr", value: string) {
  const dictionary = financeUiTranslations[locale] as unknown as Record<string, string>;
  return dictionary[value] ?? value;
}

function money(value: number, settings?: Settings, locale = "en") {
  const currency = settings?.currencyCode || "SDG";
  const scale = settings?.currencyScale ?? 2;
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: scale, maximumFractionDigits: scale }).format((Number(value) || 0) / (10 ** scale));
  } catch {
    return `${((Number(value) || 0) / (10 ** scale)).toFixed(scale)} ${currency}`;
  }
}
function escapeHtml(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char] || char));
}

export default function FinanceManager({ initialTab, locale, canApprove }: Props) {
  const router = useRouter();
  const tx = (value: string) => ft(locale, value);
  const [tab] = useState<Tab>(initialTab);
  const [financeMode, setFinanceMode] = useState<FinanceMode>("simple");
  const activeTab: Tab = financeMode === "simple" && (tab === "cashbook" || tab === "settings") ? "overview" : tab;
  const [modeReady, setModeReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [settings, setSettings] = useState<Settings>({ currencyCode: "SDG", currencyScale: 2, invoicePrefix: "INV", receiptPrefix: "RCT" });
  const [overview, setOverview] = useState<AnyRecord | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [fees, setFees] = useState<AnyRecord | null>(null);
  const [payments, setPayments] = useState<AnyRecord[]>([]);
  const [salaryReceipt, setSalaryReceipt] = useState<AnyRecord | null>(null);
  const [payroll, setPayroll] = useState<AnyRecord | null>(null);
  const [cashbook, setCashbook] = useState<AnyRecord | null>(null);
  const [auditLogs, setAuditLogs] = useState<AnyRecord[]>([]);

  const [categoryName, setCategoryName] = useState("");
  const [feeName, setFeeName] = useState("");
  const [feeCategoryId, setFeeCategoryId] = useState("");
  const [feeClassId, setFeeClassId] = useState("");
  const [feeAmount, setFeeAmount] = useState("");
  const [feeDueDate, setFeeDueDate] = useState("");
  const [feeFrequency, setFeeFrequency] = useState("one_time");
  const [feeTerm, setFeeTerm] = useState("");
  const [feeStructureId, setFeeStructureId] = useState("");
  const [customEnrollmentId, setCustomEnrollmentId] = useState("");
  const [simpleEnrollmentId, setSimpleEnrollmentId] = useState("");
  const [simpleInvoiceDescription, setSimpleInvoiceDescription] = useState("");
  const [simpleInvoiceAmount, setSimpleInvoiceAmount] = useState("");
  const [customDescription, setCustomDescription] = useState("");
  const [customAmount, setCustomAmount] = useState("");
  const [customDiscount, setCustomDiscount] = useState("");
  const [customDueDate, setCustomDueDate] = useState("");
  const [paymentInvoiceId, setPaymentInvoiceId] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentAccountId, setPaymentAccountId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");

  const [staffUserId, setStaffUserId] = useState("");
  const [basicSalary, setBasicSalary] = useState("");
  const [salaryEffectiveFrom, setSalaryEffectiveFrom] = useState(today());
  const [allowanceName, setAllowanceName] = useState(locale === "ar" ? "بدل مواصلات" : locale === "fr" ? "Indemnité de transport" : "Transport allowance");
  const [allowanceAmount, setAllowanceAmount] = useState("");
  const [deductionName, setDeductionName] = useState(locale === "ar" ? "استقطاع آخر" : locale === "fr" ? "Autre retenue" : "Other deduction");
  const [deductionAmount, setDeductionAmount] = useState("");
  const [periodMonth, setPeriodMonth] = useState(String(new Date().getMonth() + 1));
  const [periodYear, setPeriodYear] = useState(String(new Date().getFullYear()));
  const [payrollPaymentItemId, setPayrollPaymentItemId] = useState("");
  const [payrollPaymentAmount, setPayrollPaymentAmount] = useState("");
  const [payrollPaymentMethod, setPayrollPaymentMethod] = useState("cash");
  const [advanceAmount, setAdvanceAmount] = useState("");
  const [advancePurpose, setAdvancePurpose] = useState("");
  const [advanceDeductionItemId, setAdvanceDeductionItemId] = useState("");
  const [advanceDeductionId, setAdvanceDeductionId] = useState("");
  const [advanceDeductionAmount, setAdvanceDeductionAmount] = useState("");
  const [adjustmentItemId, setAdjustmentItemId] = useState("");
  const [adjustmentType, setAdjustmentType] = useState("deduction");
  const [adjustmentDescription, setAdjustmentDescription] = useState("");
  const [adjustmentAmount, setAdjustmentAmount] = useState("");

  const [expenseCategoryName, setExpenseCategoryName] = useState("");
  const [expenseCategoryId, setExpenseCategoryId] = useState("");
  const [expenseDescription, setExpenseDescription] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [incomeTitle, setIncomeTitle] = useState("");
  const [incomeAmount, setIncomeAmount] = useState("");
  const [cashAccountId, setCashAccountId] = useState("");
  const [cashMethod, setCashMethod] = useState("cash");
  const [accountName, setAccountName] = useState("");
  const [simpleAccountName, setSimpleAccountName] = useState("");
  const [accountType, setAccountType] = useState("cash");
  const [openingBalance, setOpeningBalance] = useState("");
  const [currencyCode, setCurrencyCode] = useState("SDG");
  const [currencyScale, setCurrencyScale] = useState("2");
  const [invoicePrefix, setInvoicePrefix] = useState("INV");
  const [receiptPrefix, setReceiptPrefix] = useState("RCT");

  const request = useCallback(async (url: string, options?: RequestInit) => {
    const response = await fetch(url, { cache: "no-store", ...options, headers: { "Content-Type": "application/json", ...(options?.headers || {}) } });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "The request failed.");
    return result;
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const applyAccounts = (next: Account[]) => {
      setAccounts(next);
      const firstActiveId = next.find((account) => account.isActive)?.id || "";
      setCashAccountId((current) => current || firstActiveId);
      setPaymentAccountId((current) => current || firstActiveId);
    };
    try {
      if (activeTab === "overview") {
        const result = await request("/api/finance");
        setOverview(result);
        setSettings(result.settings);
        applyAccounts(result.accounts || []);
      } else if (activeTab === "fees") {
        const [feeResult, paymentResult, accountResult] = await Promise.all([
          request("/api/finance/fees"), request("/api/finance/payments"), request("/api/finance/accounts"),
        ]);
        setFees(feeResult); setPayments(paymentResult.payments || []); applyAccounts(accountResult.accounts || []);
        setSettings(feeResult.settings);
      } else if (activeTab === "payroll") {
        const [payrollResult, accountResult] = await Promise.all([request("/api/finance/payroll"), request("/api/finance/accounts")]);
        setPayroll(payrollResult); applyAccounts(accountResult.accounts || []); setSettings(payrollResult.settings);
      } else if (activeTab === "cashbook") {
        const result = await request("/api/finance/cashbook");
        setCashbook(result); applyAccounts(result.accounts || []);
        const settingResult = await request("/api/finance/settings");
        setSettings(settingResult.settings);
      } else {
        const [settingResult, accountResult] = await Promise.all([request("/api/finance/settings"), request("/api/finance/accounts")]);
        setSettings(settingResult.settings); applyAccounts(accountResult.accounts || []);
        if (canApprove) {
          const auditResult = await request("/api/finance/audit");
          setAuditLogs(auditResult.logs || []);
        }
        setCurrencyCode(settingResult.settings.currencyCode);
        setCurrencyScale(String(settingResult.settings.currencyScale));
        setInvoicePrefix(settingResult.settings.invoicePrefix);
        setReceiptPrefix(settingResult.settings.receiptPrefix);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to load finance data.");
    } finally {
      setLoading(false);
    }
  }, [request, activeTab, canApprove]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("taseety.finance.mode");
      if (saved === "advanced" || saved === "simple") setFinanceMode(saved);
    } finally {
      setModeReady(true);
    }
  }, []);

  useEffect(() => {
    if (!modeReady) return;
    window.localStorage.setItem("taseety.finance.mode", financeMode);
  }, [financeMode, modeReady]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  const activeAccounts = useMemo(() => accounts.filter((account) => account.isActive), [accounts]);

  async function submit(action: () => Promise<unknown>, message: string) {
    setSaving(true); setError(""); setSuccess("");
    try { await action(); setSuccess(message); await load(); router.refresh(); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "The operation failed."); }
    finally { setSaving(false); }
  }

  function post(url: string, body: AnyRecord) {
    return request(url, { method: "POST", body: JSON.stringify(body) });
  }

  function printStaffReceipt(receipt: AnyRecord) {
    const win = window.open("", "_blank", "width=720,height=800");
    if (!win) { setError(tx("Allow pop-ups to print the receipt.")); return; }
    const body = `<html><head><title>${escapeHtml(tx("Salary payment receipt"))} ${escapeHtml(receipt.receiptNumber)}</title><style>body{font-family:Arial,sans-serif;padding:36px;color:#111}h1{font-size:22px}.amount{font-size:24px;font-weight:bold;margin-top:24px}</style></head><body><h1>${escapeHtml(tx("Salary payment receipt"))}</h1><p>${escapeHtml(tx("Receipt"))}: ${escapeHtml(receipt.receiptNumber)}</p><p>${escapeHtml(tx("Date"))}: ${escapeHtml(receipt.paidAt)}</p><p>${escapeHtml(tx("Staff"))}: ${escapeHtml(receipt.staffName)}</p><p>${escapeHtml(tx("Payment method"))}: ${escapeHtml(receipt.paymentMethod)}</p><p>${escapeHtml(tx("Account"))}: ${escapeHtml(receipt.accountName)}</p><p class="amount">${escapeHtml(money(receipt.amount, settings, locale))}</p><p>${escapeHtml(tx("Thank you."))}</p><script>window.onload=()=>window.print()</script></body></html>`;
    win.document.open(); win.document.write(body); win.document.close();
  }

  function printReceipt(payment: AnyRecord) {
    const win = window.open("", "_blank", "width=720,height=800");
    if (!win) { setError("Allow pop-ups to print the receipt."); return; }
    const body = `<html><head><title>${escapeHtml(tx("Receipt"))} ${escapeHtml(payment.receiptNumber)}</title><style>body{font-family:Arial,sans-serif;padding:36px;color:#111}h1{font-size:22px}table{width:100%;border-collapse:collapse;margin-top:24px}td{padding:10px;border-bottom:1px solid #ddd}.amount{font-size:24px;font-weight:bold;margin-top:24px}</style></head><body><h1>${escapeHtml(tx("Payment receipt"))}</h1><p>${escapeHtml(tx("Receipt"))}: ${escapeHtml(payment.receiptNumber)}</p><p>${escapeHtml(tx("Date"))}: ${escapeHtml(payment.paidAt)}</p><p>${escapeHtml(tx("Student"))}: ${escapeHtml(payment.studentName)}</p><p>${escapeHtml(tx("Admission no."))}: ${escapeHtml(payment.admissionNumber)}</p><p>${escapeHtml(tx("Payment method"))}: ${escapeHtml(payment.paymentMethod)}</p><p>${escapeHtml(tx("Account"))}: ${escapeHtml(payment.accountName)}</p><p class="amount">${escapeHtml(money(payment.amount, settings, locale))}</p><p>${escapeHtml(tx("Thank you."))}</p><script>window.onload=()=>window.print()</script></body></html>`;
    win.document.open(); win.document.write(body); win.document.close();
  }

  async function reverseCashEntry(transaction: AnyRecord) {
    if (!canApprove || transaction.status !== "posted") return;
    const reason = window.prompt("Enter the reason for reversing this financial transaction:");
    if (!reason?.trim()) return;
    const sourceType = transaction.sourceType;
    if (sourceType === "student_payment") {
      await submit(() => post("/api/finance/payments", { action: "void_payment", paymentId: transaction.sourceId, reason }), tx('Student payment reversed.'));
    } else if (sourceType === "payroll_payment") {
      await submit(() => post("/api/finance/payroll", { action: "void_salary_payment", paymentId: transaction.sourceId, reason }), tx('Salary payment reversed.'));
    } else if (sourceType === "staff_advance") {
      await submit(() => post("/api/finance/payroll", { action: "void_advance", advanceId: transaction.sourceId, reason }), tx('Staff advance reversed.'));
    } else if (sourceType === "school_expense") {
      await submit(() => post("/api/finance/cashbook", { action: "void_expense", id: transaction.sourceId, reason }), tx('Expense reversed.'));
    } else if (sourceType === "other_income") {
      await submit(() => post("/api/finance/cashbook", { action: "void_income", id: transaction.sourceId, reason }), tx('Other income reversed.'));
    } else {
      setError("This transaction type cannot be reversed from this screen.");
    }
  }

  const tabs: { id: Tab; label: string; href: string }[] = financeMode === "simple" ? [
    { id: "overview", label: tx("Home"), href: "/finance" },
    { id: "fees", label: tx("Student payments"), href: "/finance/fees" },
    { id: "payroll", label: tx("Staff salaries"), href: "/finance/payroll" },
  ] : [
    { id: "overview", label: tx("Overview"), href: "/finance" },
    { id: "fees", label: tx("Student Fees"), href: "/finance/fees" },
    { id: "payroll", label: tx("Staff Payroll"), href: "/finance/payroll" },
    { id: "cashbook", label: tx("Cashbook"), href: "/finance/cashbook" },
    { id: "settings", label: tx("Settings"), href: "/finance/settings" },
  ];

  return (
    <main className="min-h-[calc(100dvh-5rem)] text-slate-900 dark:text-slate-100" dir={locale === "ar" ? "rtl" : "ltr"}>
      <header className="mb-5">
        <p className="text-sm font-medium text-blue-700 dark:text-blue-300">{tx("School administration")}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{tx("Finance & Accounting")}</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{financeMode === "simple" ? tx("Collect student payments and pay staff salaries.") : tx("Student fees, staff payroll, income, expenses and cash movement.")}</p>
        <div className="mt-4 inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-900" role="group" aria-label={tx("Finance interface mode")}>
          <button type="button" aria-pressed={financeMode === "simple"} onClick={() => setFinanceMode("simple")} className={`rounded-lg px-4 py-2 text-sm font-semibold ${financeMode === "simple" ? "bg-blue-700 text-white shadow-sm" : "text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"}`}>{tx("Simple")}</button>
          <button type="button" aria-pressed={financeMode === "advanced"} onClick={() => setFinanceMode("advanced")} className={`rounded-lg px-4 py-2 text-sm font-semibold ${financeMode === "advanced" ? "bg-blue-700 text-white shadow-sm" : "text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"}`}>{tx("Advanced")}</button>
        </div>
      </header>

      <nav className="mb-5 flex gap-2 overflow-x-auto border-b border-slate-200 pb-2 dark:border-slate-800" aria-label="Finance sections">
        {tabs.map((item) => <Link key={item.id} href={item.href} aria-current={activeTab === item.id ? "page" : undefined}
          className={`shrink-0 rounded-lg px-3 py-2 text-sm font-medium ${activeTab === item.id ? "bg-blue-700 text-white" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"}`}>{item.label}</Link>)}
      </nav>

      {error && <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{error}</div>}
      {success && <div role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">{success}</div>}
      {loading ? <div className={cardClass}>{tx("Loading finance data…" )}</div> : null}

      {!loading && activeTab === "overview" && financeMode === "simple" && !activeAccounts.length && <section className={`${cardClass} mb-4`}>
        <h2 className="font-semibold">{tx("Set up cash account")}</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{tx("Create one cash account before recording student or salary payments. You can add bank accounts later in Advanced mode.")}</p>
        <form className="mt-3 flex flex-col gap-2 sm:flex-row" onSubmit={(event) => { event.preventDefault(); void submit(() => post("/api/finance/accounts", { name: simpleAccountName, accountType: "cash", openingBalance: 0 }), tx("Cash account created.")); }}>
          <input className={`${inputClass} mt-0 sm:max-w-sm`} value={simpleAccountName} onChange={(event) => setSimpleAccountName(event.target.value)} required placeholder={tx("Main cash box")} aria-label={tx("Cash account name")} />
          <button className={buttonClass} disabled={saving}>{tx("Create cash account")}</button>
        </form>
      </section>}
      {!loading && activeTab === "overview" && financeMode === "simple" && <section className="grid gap-4 md:grid-cols-2">
        <Link href="/finance/fees" className={`${cardClass} group transition hover:border-blue-300 hover:shadow-md`}>
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"><Receipt size={24} /></span>
          <h2 className="mt-4 text-lg font-bold">{tx("Student payments")}</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{tx("Find a student, receive a full or partial payment, and print the receipt.")}</p>
          <span className="mt-4 inline-flex rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white">{tx("Open student payments")}</span>
        </Link>
        <Link href="/finance/payroll" className={`${cardClass} group transition hover:border-blue-300 hover:shadow-md`}>
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"><Banknote size={24} /></span>
          <h2 className="mt-4 text-lg font-bold">{tx("Staff salaries")}</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{tx("View monthly salaries, record payments, and track what remains unpaid.")}</p>
          <span className="mt-4 inline-flex rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white">{tx("Open staff salaries")}</span>
        </Link>
      </section>}

      {!loading && activeTab === "overview" && overview && financeMode === "advanced" && <>
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Student fees collected", overview.summary.feesCollected],
            ["Student fees outstanding", overview.summary.feesOutstanding],
            ["Staff salaries due", overview.summary.salariesDue],
            ["Staff salaries paid", overview.summary.salariesPaid],
            ["Other income", overview.summary.otherIncome],
            ["Operational expenses", overview.summary.expenses],
            ["Cash received", overview.summary.cashIn],
            ["Cash paid out", overview.summary.cashOut],
            ["Net cash movement", overview.summary.netCashMovement],
          ].map(([label, value]) => <article key={String(label)} className={cardClass}>
            <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
            <p className="mt-2 text-2xl font-bold tracking-tight">{money(Number(value), settings, locale)}</p>
          </article>)}
        </section>
        <section className="mt-5 grid gap-5 xl:grid-cols-2">
          <div className={cardClass}>
            <h2 className="font-semibold">{tx('Cash and bank accounts')}</h2>
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {(overview.accounts || []).map((account: Account) => <div key={account.id} className="flex items-center justify-between gap-3 py-3">
                <div><p className="font-medium">{account.name}</p><p className="text-xs capitalize text-slate-500">{account.accountType.replace("_", " ")}</p></div>
                <p className="font-semibold">{money(account.balance || 0, settings, locale)}</p>
              </div>)}
              {!overview.accounts?.length && <p className="py-4 text-sm text-slate-500">{tx('Create a cash or bank account in Finance Settings to start recording transactions.')}</p>}
            </div>
          </div>
          <div className={cardClass}>
            <h2 className="font-semibold">{tx('Recent cashbook transactions')}</h2>
            <div className="mt-3 space-y-2">
              {(overview.recentTransactions || []).map((item: AnyRecord) => <div key={item.id} className="flex items-center justify-between gap-3 border-b border-slate-100 py-2 last:border-0 dark:border-slate-800">
                <div className="min-w-0"><p className="truncate text-sm font-medium">{item.sourceType.replaceAll("_", " ")}</p><p className="text-xs text-slate-500">{item.transactionDate} · {item.paymentMethod}</p></div>
                <p className={`shrink-0 text-sm font-semibold ${item.direction === "inflow" ? "text-emerald-600" : "text-rose-600"}`}>{item.direction === "inflow" ? "+" : "−"}{money(item.amount, settings, locale)}</p>
              </div>)}
              {!overview.recentTransactions?.length && <p className="py-4 text-sm text-slate-500">{tx('No financial transactions recorded yet.')}</p>}
            </div>
          </div>
        </section>
      </>}

      {!loading && activeTab === "fees" && fees && <>
        {financeMode === "advanced" && <section className="grid gap-5 xl:grid-cols-2">
          <div className={cardClass}>
            <h2 className="font-semibold">{tx('Fee categories')}</h2>
            <form className="mt-3 flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); void submit(() => post("/api/finance/fees", { action: "create_category", name: categoryName }), tx('Fee category created.')); setCategoryName(""); }}>
              <input className={`${inputClass} mt-0 min-w-0 flex-1`} value={categoryName} onChange={(event) => setCategoryName(event.target.value)} placeholder="e.g. Tuition, Transport, Books" required />
              <button className={buttonClass} disabled={saving}>{tx('Add category')}</button>
            </form>
            <div className="mt-3 flex flex-wrap gap-2">{fees.categories.map((item: AnyRecord) => <span key={item.id} className="rounded-full bg-slate-100 px-3 py-1 text-xs dark:bg-slate-800">{item.name}</span>)}</div>
          </div>
          <div className={cardClass}>
            <h2 className="font-semibold">{tx('Create fee structure')}</h2>
            <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); void submit(() => post("/api/finance/fees", { action: "create_structure", academicYearId: fees.activeYear?.id, categoryId: feeCategoryId, classId: feeClassId || null, name: feeName, amount: feeAmount, dueDate: feeDueDate, frequency: feeFrequency, term: feeTerm }), tx('Fee structure saved.')); }}>
              <label className={labelClass}>{tx('Fee name')}<input className={inputClass} value={feeName} onChange={(e) => setFeeName(e.target.value)} required placeholder="Annual tuition" /></label>
              <label className={labelClass}>{tx('Category')}<select className={inputClass} value={feeCategoryId} onChange={(e) => setFeeCategoryId(e.target.value)} required><option value="">{tx('Select category')}</option>{fees.categories.map((x: AnyRecord) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
              <label className={labelClass}>{tx('Class (blank = all classes)')}<select className={inputClass} value={feeClassId} onChange={(e) => setFeeClassId(e.target.value)}><option value="">{tx('All classes')}</option>{fees.classes.map((x: AnyRecord) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
              <label className={labelClass}>{tx("Amount")} ({settings.currencyCode})<input className={inputClass} type="number" min="0.01" step="any" value={feeAmount} onChange={(e) => setFeeAmount(e.target.value)} required /></label>
              <label className={labelClass}>{tx('Frequency')}<select className={inputClass} value={feeFrequency} onChange={(e) => setFeeFrequency(e.target.value)}><option value="one_time">{tx('One time')}</option><option value="term">{tx('Per term')}</option><option value="monthly">{tx('Monthly')}</option><option value="yearly">{tx('Yearly')}</option></select></label>
              <label className={labelClass}>{tx('Term / cycle')}<input className={inputClass} value={feeTerm} onChange={(e) => setFeeTerm(e.target.value)} placeholder="Term 1 / January / Annual" /></label>
              <label className={labelClass}>{tx('Due date')}<input className={inputClass} type="date" value={feeDueDate} onChange={(e) => setFeeDueDate(e.target.value)} /></label>
              <div className="sm:col-span-2"><button className={buttonClass} disabled={saving || !fees.activeYear}>{tx('Save fee structure')}</button></div>
            </form>
            {!fees.activeYear && <p className="mt-2 text-xs text-amber-600">{tx('There is no active academic year.')}</p>}
          </div>
        </section>}

        {financeMode === "advanced" && <section className={`${cardClass} mt-5`}>
          <h2 className="font-semibold">{tx('Generate student invoices')}</h2>
          <p className="mt-1 text-sm text-slate-500">Create one invoice for each enrolled student covered by the selected fee structure. Re-running skips invoices already generated from that structure.</p>
          <form className="mt-3 flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); void submit(() => post("/api/finance/fees", { action: "generate_invoices", structureId: feeStructureId }), tx('Invoice generation completed.')); }}>
            <select className={`${inputClass} mt-0 min-w-0 flex-1`} value={feeStructureId} onChange={(e) => setFeeStructureId(e.target.value)} required><option value="">{tx('Select fee structure')}</option>{fees.structures.map((x: AnyRecord) => <option key={x.id} value={x.id}>{x.name} · {money(x.amount, settings, locale)}</option>)}</select>
            <button className={buttonClass} disabled={saving}>{tx('Generate invoices')}</button>
          </form>
        </section>}

        {financeMode === "advanced" && <section className={`${cardClass} mt-5`}>
          <h2 className="font-semibold">{tx('Additional charges / individual invoice')}</h2>
          <form className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5" onSubmit={(event) => { event.preventDefault(); void submit(() => post("/api/finance/fees", { action: "create_invoice", enrollmentId: customEnrollmentId, dueDate: customDueDate, items: [{ description: customDescription, amount: customAmount, discount: customDiscount || 0 }] }), tx('Individual invoice issued.')); }}>
            <label className={`${labelClass} lg:col-span-2`}>{tx("Student" )}<select className={inputClass} value={customEnrollmentId} onChange={(e) => setCustomEnrollmentId(e.target.value)} required><option value="">{tx("Select student")}</option>{fees.enrollments.map((x: AnyRecord) => <option key={x.id} value={x.id}>{x.firstName} {x.middleName} {x.lastName} · {x.className}</option>)}</select></label>
            <label className={labelClass}>{tx("Description")}<input className={inputClass} value={customDescription} onChange={(e) => setCustomDescription(e.target.value)} required placeholder={tx('Books / exam fee')} /></label>
            <label className={labelClass}>{tx("Amount" )}<input className={inputClass} type="number" min="0.01" step="any" value={customAmount} onChange={(e) => setCustomAmount(e.target.value)} required /></label>
            <label className={labelClass}>{tx('Discount')}<input className={inputClass} type="number" min="0" step="any" value={customDiscount} onChange={(e) => setCustomDiscount(e.target.value)} /></label>
            <label className={labelClass}>{tx('Due date')}<input className={inputClass} type="date" value={customDueDate} onChange={(e) => setCustomDueDate(e.target.value)} /></label>
            <div className="flex items-end"><button className={buttonClass} disabled={saving}>{tx('Issue invoice')}</button></div>
          </form>
        </section>}

        {financeMode === "simple" && <section className={`${cardClass} mt-5`}>
          <h2 className="font-semibold">{tx("Create student charge")}</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{tx("Create a student fee first, then record one or more instalments against its balance.")}</p>
          <form className="mt-3 grid gap-3 sm:grid-cols-3" onSubmit={(event) => { event.preventDefault(); void submit(() => post("/api/finance/fees", { action: "create_invoice", enrollmentId: simpleEnrollmentId, items: [{ description: simpleInvoiceDescription, quantity: 1, amount: simpleInvoiceAmount }] }), tx("Student charge created.")); setSimpleInvoiceAmount(""); }}>
            <label className={labelClass}>{tx("Student")}<select className={inputClass} value={simpleEnrollmentId} onChange={(event) => setSimpleEnrollmentId(event.target.value)} required><option value="">{tx("Select student")}</option>{fees.enrollments.map((student: AnyRecord) => <option key={student.id} value={student.id}>{[student.firstName, student.middleName, student.lastName].filter(Boolean).join(" ")} · {student.admissionNumber} · {student.className}</option>)}</select></label>
            <label className={labelClass}>{tx("Description")}<input className={inputClass} value={simpleInvoiceDescription} onChange={(event) => setSimpleInvoiceDescription(event.target.value)} required /></label>
            <label className={labelClass}>{tx("Amount")}<input className={inputClass} type="number" min="0.01" step="any" value={simpleInvoiceAmount} onChange={(event) => setSimpleInvoiceAmount(event.target.value)} required /></label>
            <div className="sm:col-span-3"><button className={buttonClass} disabled={saving || !fees.enrollments.length}>{tx("Create student charge")}</button></div>
          </form>
        </section>}

        <section className={`${cardClass} mt-5`}>
          <h2 className="font-semibold">{financeMode === "simple" ? tx("Student balances and payments") : "Student invoices"}</h2>
          <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[760px] text-start text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800"><tr><th className="p-3 text-start">{tx("Invoice" )}</th><th className="p-3 text-start">{tx("Student" )}</th><th className="p-3 text-start">{tx("Date" )}</th><th className="p-3 text-end">{tx("Total" )}</th><th className="p-3 text-end">{tx("Paid" )}</th><th className="p-3 text-end">{tx("Balance" )}</th><th className="p-3 text-start">{tx("Action" )}</th></tr></thead>
            <tbody>{fees.invoices.map((invoice: AnyRecord) => <tr key={invoice.id} className="border-t border-slate-100 dark:border-slate-800"><td className="p-3 font-medium">{invoice.invoiceNumber}<span className="block text-xs text-slate-500">{invoice.status}</span></td><td className="p-3">{invoice.studentName}<span className="block text-xs text-slate-500">{invoice.admissionNumber} · {invoice.className}</span></td><td className="p-3">{invoice.issueDate}</td><td className="p-3 text-end">{money(invoice.total, settings, locale)}</td><td className="p-3 text-end">{money(invoice.paid, settings, locale)}</td><td className="p-3 text-end font-semibold">{money(invoice.balance, settings, locale)}</td><td className="p-3">{invoice.status === "issued" && invoice.balance > 0 ? <div className="flex flex-wrap gap-1"><button className={secondaryButton} onClick={() => { setPaymentInvoiceId(invoice.id); setPaymentAmount(String(invoice.balance / (10 ** settings.currencyScale))); document.getElementById("receive-payment")?.scrollIntoView({ behavior: "smooth" }); }}>{tx("Receive payment" )}</button>{canApprove && invoice.paid === 0 && <button className={secondaryButton} onClick={() => { const reason = window.prompt("Reason for voiding this invoice:"); if (reason?.trim()) void submit(() => post("/api/finance/fees", { action: "void_invoice", invoiceId: invoice.id, reason }), tx('Invoice voided.')); }}>{tx("Void" )}</button>}</div> : "—"}</td></tr>)}
            {!fees.invoices.length && <tr><td colSpan={7} className="p-6 text-center text-slate-500">{tx("No invoices have been issued." )}</td></tr>}</tbody>
          </table></div>
        </section>

        <section id="receive-payment" className={`${cardClass} mt-5`}>
          <h2 className="font-semibold">{tx("Receive student payment")}</h2>
          <form className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5" onSubmit={(event) => { event.preventDefault(); void submit(() => post("/api/finance/payments", { invoiceId: paymentInvoiceId, amount: paymentAmount, accountId: paymentAccountId, paymentMethod, paidAt: today() }), tx('Payment received and receipt recorded.')); }}>
            <label className={`${labelClass} lg:col-span-2`}>{tx("Invoice" )}<select className={inputClass} value={paymentInvoiceId} onChange={(e) => setPaymentInvoiceId(e.target.value)} required><option value="">{tx("Select outstanding invoice" )}</option>{fees.invoices.filter((x: AnyRecord) => x.status === "issued" && x.balance > 0).map((x: AnyRecord) => <option key={x.id} value={x.id}>{x.invoiceNumber} · {x.studentName} · {money(x.balance, settings, locale)} due</option>)}</select></label>
            <label className={labelClass}>{tx("Amount" )}<input className={inputClass} type="number" min="0.01" step="any" value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} required /></label>
            <label className={labelClass}>{tx("Account")}<select className={inputClass} value={paymentAccountId} onChange={(e) => setPaymentAccountId(e.target.value)} required><option value="">{tx("Select account" )}</option>{activeAccounts.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
            <label className={labelClass}>{tx("Method" )}<select className={inputClass} value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}><option value="cash">{tx("Cash" )}</option><option value="bank_transfer">{tx("Bank transfer" )}</option><option value="mobile_money">{tx("Mobile money" )}</option><option value="card">{tx("Card" )}</option><option value="other">{tx("Other" )}</option></select></label>
            <div className="flex items-end"><button className={buttonClass} disabled={saving || !activeAccounts.length}>{tx("Record payment" )}</button></div>
          </form>
          {!activeAccounts.length && <p className="mt-2 text-sm text-amber-600">{tx("Create an active financial account in Settings before receiving payments.")}</p>}
        </section>

        <section className={`${cardClass} mt-5`}>
          <h2 className="font-semibold">{tx("Payment history and receipts")}</h2>
          <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[680px] text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-800"><tr><th className="p-3 text-start">{tx("Receipt")}</th><th className="p-3 text-start">{tx("Student" )}</th><th className="p-3 text-start">{tx("Date" )}</th><th className="p-3 text-start">{tx("Account / method")}</th><th className="p-3 text-end">{tx("Amount" )}</th><th className="p-3">{tx("Status")}</th><th className="p-3">{tx("Print")}</th></tr></thead><tbody>
            {payments.map((payment) => <tr key={payment.id} className="border-t border-slate-100 dark:border-slate-800"><td className="p-3 font-medium">{payment.receiptNumber}</td><td className="p-3">{payment.studentName}</td><td className="p-3">{payment.paidAt}</td><td className="p-3">{payment.accountName}<span className="block text-xs text-slate-500">{payment.paymentMethod}</span></td><td className="p-3 text-end">{money(payment.amount, settings, locale)}</td><td className="p-3">{payment.status}</td><td className="p-3"><button className={secondaryButton} onClick={() => printReceipt(payment)}>{tx("Print")}</button></td></tr>)}
            {!payments.length && <tr><td colSpan={7} className="p-6 text-center text-slate-500">{tx("No payments recorded.")}</td></tr>}
          </tbody></table></div>
        </section>
      </>}

      {!loading && activeTab === "payroll" && payroll && <>
        {financeMode === "simple" && <section className={`${cardClass} mb-5`}>
          <h2 className="font-semibold">{tx("Prepare staff salaries")}</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{tx("Set each staff member's monthly salary once. Then create the payroll for the month.")}</p>
          <form className="mt-3 grid gap-3 sm:grid-cols-3" onSubmit={(event) => { event.preventDefault(); void submit(() => post("/api/finance/payroll", { action: "save_salary_structure", staffUserId, basicSalary, effectiveFrom: salaryEffectiveFrom, components: [] }), tx("Staff salary saved.")); setBasicSalary(""); }}>
            <label className={labelClass}>{tx("Staff")}<select className={inputClass} value={staffUserId} onChange={(event) => setStaffUserId(event.target.value)} required><option value="">{tx("Select staff")}</option>{payroll.staff.map((person: AnyRecord) => <option key={person.userId} value={person.userId}>{person.name}{person.employeeId ? ` · ${person.employeeId}` : ""}</option>)}</select></label>
            <label className={labelClass}>{tx("Basic monthly salary")}<input className={inputClass} type="number" min="0.01" step="any" value={basicSalary} onChange={(event) => setBasicSalary(event.target.value)} required /></label>
            <label className={labelClass}>{tx("Effective from")}<input className={inputClass} type="date" value={salaryEffectiveFrom} onChange={(event) => setSalaryEffectiveFrom(event.target.value)} required /></label>
            <div className="sm:col-span-3 flex flex-wrap items-center gap-2"><button className={buttonClass} disabled={saving}>{tx("Save staff salary")}</button></div>
          </form>
          <form className="mt-4 flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800" onSubmit={(event) => { event.preventDefault(); void submit(() => post("/api/finance/payroll", { action: "generate_period", year: periodYear, month: periodMonth }), tx("Monthly payroll created.")); }}>
            <label className={labelClass}>{tx("Month")}<select className={inputClass} value={periodMonth} onChange={(event) => setPeriodMonth(event.target.value)}>{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>{new Date(2020, index, 1).toLocaleString(locale, { month: "long" })}</option>)}</select></label>
            <label className={labelClass}>{tx("Year")}<input className={inputClass} type="number" min="2000" max="2200" value={periodYear} onChange={(event) => setPeriodYear(event.target.value)} /></label>
            <button className={buttonClass} disabled={saving || !payroll.structures.length || payroll.periods.some((period: AnyRecord) => period.periodYear === Number(periodYear) && period.periodMonth === Number(periodMonth))}>{tx("Create monthly payroll")}</button>
          </form>
          {!payroll.structures.length && <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">{tx("Save at least one staff salary before creating monthly payroll.")}</p>}
        </section>}
        {financeMode === "advanced" && <section className="grid gap-5 xl:grid-cols-2">
          <div className={cardClass}>
            <h2 className="font-semibold">{tx('Staff salary structure')}</h2>
            <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); const components = [{ componentType: "allowance", name: allowanceName, amount: allowanceAmount }, { componentType: "deduction", name: deductionName, amount: deductionAmount }].filter((x) => Number(x.amount) > 0); void submit(() => post("/api/finance/payroll", { action: "save_salary_structure", staffUserId, basicSalary, effectiveFrom: salaryEffectiveFrom, components }), tx('Salary structure saved. Existing payroll snapshots remain unchanged.')); }}>
              <label className={`${labelClass} sm:col-span-2`}>{tx('Staff member')}<select className={inputClass} value={staffUserId} onChange={(e) => setStaffUserId(e.target.value)} required><option value="">{tx("Select staff")}</option>{payroll.staff.map((x: AnyRecord) => <option key={x.userId} value={x.userId}>{x.name}{x.employeeId ? ` · ${x.employeeId}` : ""}</option>)}</select></label>
              <label className={labelClass}>{tx('Basic monthly salary')}<input className={inputClass} type="number" min="0" step="any" value={basicSalary} onChange={(e) => setBasicSalary(e.target.value)} required /></label>
              <label className={labelClass}>{tx('Effective from')}<input className={inputClass} type="date" value={salaryEffectiveFrom} onChange={(e) => setSalaryEffectiveFrom(e.target.value)} required /></label>
              <label className={labelClass}>{tx('Allowance name')}<input className={inputClass} value={allowanceName} onChange={(e) => setAllowanceName(e.target.value)} /></label>
              <label className={labelClass}>{tx('Allowance amount')}<input className={inputClass} type="number" min="0" step="any" value={allowanceAmount} onChange={(e) => setAllowanceAmount(e.target.value)} /></label>
              <label className={labelClass}>{tx('Deduction name')}<input className={inputClass} value={deductionName} onChange={(e) => setDeductionName(e.target.value)} /></label>
              <label className={labelClass}>{tx('Deduction amount')}<input className={inputClass} type="number" min="0" step="any" value={deductionAmount} onChange={(e) => setDeductionAmount(e.target.value)} /></label>
              <div className="sm:col-span-2"><button className={buttonClass} disabled={saving}>{tx('Save salary structure')}</button></div>
            </form>
          </div>
          <div className={cardClass}>
            <h2 className="font-semibold">{tx('Generate monthly payroll')}</h2>
            <form className="mt-3 grid gap-3 sm:grid-cols-3" onSubmit={(event) => { event.preventDefault(); void submit(() => post("/api/finance/payroll", { action: "generate_period", year: periodYear, month: periodMonth }), tx('Payroll draft generated from effective salary structures.')); }}>
              <label className={labelClass}>{tx("Month")}<select className={inputClass} value={periodMonth} onChange={(e) => setPeriodMonth(e.target.value)}>{Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{new Date(2020, i, 1).toLocaleString(locale, { month: "long" })}</option>)}</select></label>
              <label className={labelClass}>{tx("Year")}<input className={inputClass} type="number" min="2000" max="2200" value={periodYear} onChange={(e) => setPeriodYear(e.target.value)} /></label>
              <div className="flex items-end"><button className={buttonClass} disabled={saving}>{tx('Generate draft')}</button></div>
            </form>
            <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
              <h3 className="font-medium">{tx('Issue staff advance')}</h3>
              <form className="mt-2 grid gap-2 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); void submit(() => post("/api/finance/payroll", { action: "create_advance", staffUserId, amount: advanceAmount, purpose: advancePurpose, accountId: cashAccountId, issuedAt: today() }), tx('Staff advance issued and recorded as cash outflow.')); }}>
                <label className={labelClass}>{tx("Staff")}<select className={inputClass} value={staffUserId} onChange={(e) => setStaffUserId(e.target.value)} required><option value="">{tx("Select staff")}</option>{payroll.staff.map((x: AnyRecord) => <option key={x.userId} value={x.userId}>{x.name}</option>)}</select></label>
                <label className={labelClass}>{tx("Amount" )}<input className={inputClass} type="number" min="0.01" step="any" value={advanceAmount} onChange={(e) => setAdvanceAmount(e.target.value)} required /></label>
                <label className={`${labelClass} sm:col-span-2`}>{tx('Purpose')}<input className={inputClass} value={advancePurpose} onChange={(e) => setAdvancePurpose(e.target.value)} /></label>
                <button className={buttonClass} disabled={saving || !cashAccountId}>{tx('Issue advance')}</button>
              </form>
            </div>
          </div>
        </section>}

        <section className={`${cardClass} mt-5`}>
          <h2 className="font-semibold">{financeMode === "simple" ? tx("Monthly staff payments") : tx("Payroll periods and salary payments")}</h2>
          <div className="mt-3 space-y-4">{payroll.periods.map((period: AnyRecord) => <article key={period.id} className="rounded-lg border border-slate-200 p-3 dark:border-slate-700">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="font-semibold">{new Date(period.periodYear, period.periodMonth - 1, 1).toLocaleString(locale, { month: "long", year: "numeric" })}</h3><p className="text-xs capitalize text-slate-500">{tx("Status")}: {period.status} · {period.items.length} {tx("Staff")}</p></div>
              <div className="flex flex-wrap gap-2">{period.status === "draft" && canApprove && <button className={buttonClass} disabled={saving} onClick={() => void submit(() => post("/api/finance/payroll", { action: "approve_period", periodId: period.id }), tx('Payroll approved. Salary records are now ready for payment.'))}>{tx("Approve payroll")}</button>}{period.status === "approved" && canApprove && <button className={secondaryButton} disabled={saving} onClick={() => void submit(() => post("/api/finance/payroll", { action: "close_period", periodId: period.id }), tx('Payroll period closed.'))}>{tx('Close period')}</button>}</div>
            </div>
            <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[700px] text-sm"><thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-800"><tr><th className="p-2 text-start">{tx("Staff")}</th><th className="p-2 text-end">{tx("Basic")}</th><th className="p-2 text-end">{tx("Allowances")}</th><th className="p-2 text-end">{tx("Deductions")}</th><th className="p-2 text-end">{tx("Net salary")}</th><th className="p-2 text-end">{tx("Paid" )}</th><th className="p-2 text-start">{tx("Payment")}</th></tr></thead><tbody>
              {period.items.map((item: AnyRecord) => <tr key={item.id} className="border-t border-slate-100 dark:border-slate-800"><td className="p-2">{item.staffName}{item.adjustments?.length > 0 && <span className="block text-xs text-slate-500">{item.adjustments.map((x: AnyRecord) => `${x.description}: ${money(x.amount, settings, locale)}`).join(" · ")}</span>}</td><td className="p-2 text-end">{money(item.basicSalary, settings, locale)}</td><td className="p-2 text-end">{money(item.allowancesTotal, settings, locale)}</td><td className="p-2 text-end">{money(item.deductionsTotal + item.advanceDeduction, settings, locale)}</td><td className="p-2 text-end font-semibold">{money(item.netSalary, settings, locale)}</td><td className="p-2 text-end">{money(item.paid, settings, locale)}</td><td className="p-2"><div className="flex flex-wrap gap-1">{period.status !== "draft" && item.paid < item.netSalary ? <button className={secondaryButton} onClick={() => { setPayrollPaymentItemId(item.id); setPayrollPaymentAmount(String((item.netSalary - item.paid) / (10 ** settings.currencyScale))); }}>{tx("Pay" )}</button> : item.paid >= item.netSalary ? tx("Paid") : tx("Draft")}{period.status === "draft" && <button className={secondaryButton} onClick={() => { setAdjustmentItemId(item.id); setAdjustmentDescription(""); setAdjustmentAmount(""); }}>{tx('Adjust')}</button>}{period.status === "draft" && payroll.advances.some((advance: AnyRecord) => advance.staffUserId === item.staffUserId && advance.balance > 0) && <button className={secondaryButton} onClick={() => { setAdvanceDeductionItemId(item.id); setAdvanceDeductionId(""); setAdvanceDeductionAmount(""); }}>{tx('Repay advance')}</button>}</div></td></tr>)}
            </tbody></table></div>
          </article>)}
            {!payroll.periods.length && <p className="py-5 text-center text-sm text-slate-500">{tx("No payroll periods created.")}</p>}
          </div>
        </section>

        {adjustmentItemId && <section className={`${cardClass} mt-5`}>
          <div className="flex items-center justify-between"><h2 className="font-semibold">{tx('One-time payroll adjustment')}</h2><button className={secondaryButton} onClick={() => setAdjustmentItemId("")}>{tx('Cancel')}</button></div>
          <form className="mt-3 grid gap-3 sm:grid-cols-4" onSubmit={(event) => { event.preventDefault(); void submit(() => post("/api/finance/payroll", { action: "add_adjustment", payrollItemId: adjustmentItemId, adjustmentType, description: adjustmentDescription, amount: adjustmentAmount }), tx('Payroll adjustment added to the snapshot.')); setAdjustmentItemId(""); }}>
            <label className={labelClass}>{tx('Type')}<select className={inputClass} value={adjustmentType} onChange={(e) => setAdjustmentType(e.target.value)}><option value="deduction">{tx('Deduction / absence adjustment')}</option><option value="allowance">{tx('Allowance')}</option></select></label>
            <label className={labelClass}>{tx("Description")}<input className={inputClass} value={adjustmentDescription} onChange={(e) => setAdjustmentDescription(e.target.value)} required placeholder={tx('Unpaid leave / overtime')} /></label>
            <label className={labelClass}>{tx("Amount" )}<input className={inputClass} type="number" min="0.01" step="any" value={adjustmentAmount} onChange={(e) => setAdjustmentAmount(e.target.value)} required /></label>
            <div className="flex items-end"><button className={buttonClass} disabled={saving}>{tx('Apply adjustment')}</button></div>
          </form>
        </section>}

        {advanceDeductionItemId && <section className={`${cardClass} mt-5`}>
          <div className="flex items-center justify-between"><h2 className="font-semibold">{tx('Schedule advance repayment from this payroll')}</h2><button className={secondaryButton} onClick={() => setAdvanceDeductionItemId("")}>{tx('Cancel')}</button></div>
          <form className="mt-3 grid gap-3 sm:grid-cols-3" onSubmit={(event) => { event.preventDefault(); void submit(() => post("/api/finance/payroll", { action: "set_advance_deduction", payrollItemId: advanceDeductionItemId, advanceId: advanceDeductionId, amount: advanceDeductionAmount }), tx('Advance repayment scheduled as a payroll deduction.')); setAdvanceDeductionItemId(""); }}>
            <label className={labelClass}>{tx('Open advance')}<select className={inputClass} value={advanceDeductionId} onChange={(e) => setAdvanceDeductionId(e.target.value)} required><option value="">{tx('Select advance')}</option>{payroll.advances.filter((advance: AnyRecord) => advance.staffUserId === payroll.periods.flatMap((period: AnyRecord) => period.items).find((item: AnyRecord) => item.id === advanceDeductionItemId)?.staffUserId && advance.balance > 0).map((advance: AnyRecord) => <option key={advance.id} value={advance.id}>{money(advance.balance, settings, locale)} outstanding · {advance.purpose || advance.issuedAt}</option>)}</select></label>
            <label className={labelClass}>{tx('Deduction amount')}<input className={inputClass} type="number" min="0.01" step="any" value={advanceDeductionAmount} onChange={(e) => setAdvanceDeductionAmount(e.target.value)} required /></label>
            <div className="flex items-end"><button className={buttonClass} disabled={saving}>{tx('Apply deduction')}</button></div>
          </form>
        </section>}

        {payrollPaymentItemId && <section className={`${cardClass} mt-5`}>
          <div className="flex items-center justify-between"><h2 className="font-semibold">{tx("Record salary payment" )}</h2><button className={secondaryButton} onClick={() => setPayrollPaymentItemId("")}>{tx('Cancel')}</button></div>
          <form className="mt-3 grid gap-3 sm:grid-cols-4" onSubmit={(event) => { event.preventDefault(); const item = payroll.periods.flatMap((period: AnyRecord) => period.items).find((row: AnyRecord) => row.id === payrollPaymentItemId); void submit(async () => { const result = await post("/api/finance/payroll", { action: "pay_salary", payrollItemId: payrollPaymentItemId, amount: payrollPaymentAmount, accountId: cashAccountId, paymentMethod: payrollPaymentMethod, paidAt: today() }); setSalaryReceipt({ receiptNumber: result.receiptNumber, staffName: item?.staffName || "Staff", amount: Number(payrollPaymentAmount) * (10 ** settings.currencyScale), paidAt: today(), paymentMethod: payrollPaymentMethod, accountName: activeAccounts.find((account) => account.id === cashAccountId)?.name || "" }); return result; }, tx(tx('Salary payment recorded.'))); setPayrollPaymentItemId(""); }}>
            <label className={labelClass}>{tx("Amount" )}<input className={inputClass} type="number" min="0.01" step="any" value={payrollPaymentAmount} onChange={(e) => setPayrollPaymentAmount(e.target.value)} required /></label>
            <label className={labelClass}>{tx("Account")}<select className={inputClass} value={cashAccountId} onChange={(e) => setCashAccountId(e.target.value)} required><option value="">{tx("Select account" )}</option>{activeAccounts.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
            <label className={labelClass}>{tx("Method" )}<select className={inputClass} value={payrollPaymentMethod} onChange={(e) => setPayrollPaymentMethod(e.target.value)}><option value="cash">{tx("Cash" )}</option><option value="bank_transfer">{tx("Bank transfer" )}</option><option value="mobile_money">{tx("Mobile money" )}</option><option value="card">{tx("Card" )}</option><option value="other">{tx("Other" )}</option></select></label>
            <div className="flex items-end"><button className={buttonClass} disabled={saving}>{tx("Record payment" )}</button></div>
          </form>
        </section>}
        {salaryReceipt && <section className={`${cardClass} mt-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold">{tx("Salary payment receipt")}</h3><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{salaryReceipt.receiptNumber} · {salaryReceipt.staffName} · {money(salaryReceipt.amount, settings, locale)}</p></div><button type="button" className={buttonClass} onClick={() => printStaffReceipt(salaryReceipt)}>{tx("Print receipt")}</button></div>
        </section>}

        {financeMode === "advanced" && <section className={`${cardClass} mt-5`}>
          <h2 className="font-semibold">{tx('Salary structure history')}</h2>
          <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[650px] text-sm"><thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-800"><tr><th className="p-2 text-start">{tx("Staff")}</th><th className="p-2 text-start">{tx('Effective from')}</th><th className="p-2 text-start">{tx('Effective to')}</th><th className="p-2 text-end">{tx('Basic salary')}</th><th className="p-2 text-start">{tx('Components')}</th></tr></thead><tbody>
            {payroll.structures.map((structure: AnyRecord) => <tr key={structure.id} className="border-t border-slate-100 dark:border-slate-800"><td className="p-2">{payroll.staff.find((x: AnyRecord) => x.userId === structure.staffUserId)?.name || "Staff member"}</td><td className="p-2">{structure.effectiveFrom}</td><td className="p-2">{structure.effectiveTo || "Current"}</td><td className="p-2 text-end">{money(structure.basicSalary, settings, locale)}</td><td className="p-2">{structure.components.map((part: AnyRecord) => `${part.name}: ${money(part.amount, settings, locale)}`).join(" · ") || "—"}</td></tr>)}
            {!payroll.structures.length && <tr><td colSpan={5} className="p-4 text-center text-slate-500">{tx('No salary structures saved.')}</td></tr>}
          </tbody></table></div>
        </section>}

        {financeMode === "advanced" && <section className={`${cardClass} mt-5`}>
          <h2 className="font-semibold">{tx('Open staff advances')}</h2>
          <div className="mt-3 overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-800"><tr><th className="p-2 text-start">{tx("Staff")}</th><th className="p-2 text-start">{tx("Date" )}</th><th className="p-2 text-end">{tx('Issued')}</th><th className="p-2 text-end">{tx('Repaid')}</th><th className="p-2 text-end">{tx("Balance" )}</th></tr></thead><tbody>{payroll.advances.map((advance: AnyRecord) => <tr key={advance.id} className="border-t border-slate-100 dark:border-slate-800"><td className="p-2">{payroll.staff.find((x: AnyRecord) => x.userId === advance.staffUserId)?.name || "Staff member"}</td><td className="p-2">{advance.issuedAt}</td><td className="p-2 text-end">{money(advance.amount, settings, locale)}</td><td className="p-2 text-end">{money(advance.repaid, settings, locale)}</td><td className="p-2 text-end font-semibold">{money(advance.balance, settings, locale)}</td></tr>)}</tbody></table>{!payroll.advances.length && <p className="py-4 text-sm text-slate-500">{tx('No open advances.')}</p>}</div>
        </section>}
      </>}

      {!loading && activeTab === "cashbook" && cashbook && <>
        <section className="grid gap-5 xl:grid-cols-2">
          <div className={cardClass}>
            <h2 className="font-semibold">{tx('Record school expense')}</h2>
            <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); void submit(() => post("/api/finance/cashbook", { action: "create_expense", categoryId: expenseCategoryId, description: expenseDescription, amount: expenseAmount, accountId: cashAccountId, date: today(), paymentMethod: cashMethod }), tx('Expense recorded in the cashbook.')); }}>
              <label className={labelClass}>{tx('Category')}<select className={inputClass} value={expenseCategoryId} onChange={(e) => setExpenseCategoryId(e.target.value)} required><option value="">{tx('Select category')}</option>{cashbook.categories.map((x: AnyRecord) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
              <label className={labelClass}>{tx("Description")}<input className={inputClass} value={expenseDescription} onChange={(e) => setExpenseDescription(e.target.value)} required /></label>
              <label className={labelClass}>{tx("Amount" )}<input className={inputClass} type="number" min="0.01" step="any" value={expenseAmount} onChange={(e) => setExpenseAmount(e.target.value)} required /></label>
              <label className={labelClass}>{tx('Payment method')}<select className={inputClass} value={cashMethod} onChange={(e) => setCashMethod(e.target.value)}><option value="cash">{tx("Cash" )}</option><option value="bank_transfer">{tx("Bank transfer" )}</option><option value="mobile_money">{tx("Mobile money" )}</option><option value="card">{tx("Card" )}</option><option value="other">{tx("Other" )}</option></select></label>
              <label className={labelClass}>{tx('Pay from')}<select className={inputClass} value={cashAccountId} onChange={(e) => setCashAccountId(e.target.value)} required><option value="">{tx("Select account" )}</option>{activeAccounts.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
              <div><button className={buttonClass} disabled={saving}>{tx('Record expense')}</button></div>
            </form>
            <form className="mt-4 flex gap-2 border-t border-slate-100 pt-4 dark:border-slate-800" onSubmit={(event) => { event.preventDefault(); void submit(() => post("/api/finance/cashbook", { action: "create_expense_category", name: expenseCategoryName }), tx('Expense category created.')); setExpenseCategoryName(""); }}>
              <input className={`${inputClass} mt-0 flex-1`} value={expenseCategoryName} onChange={(e) => setExpenseCategoryName(e.target.value)} placeholder="New expense category" required />
              <button className={secondaryButton} disabled={saving}>{tx('Add category')}</button>
            </form>
          </div>
          <div className={cardClass}>
            <h2 className="font-semibold">{tx('Record other income')}</h2>
            <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); void submit(() => post("/api/finance/cashbook", { action: "create_income", title: incomeTitle, amount: incomeAmount, accountId: cashAccountId, date: today(), paymentMethod: cashMethod }), "Other income recorded."); }}>
              <label className={labelClass}>{tx('Income description')}<input className={inputClass} value={incomeTitle} onChange={(e) => setIncomeTitle(e.target.value)} required placeholder="Donation / grant / other" /></label>
              <label className={labelClass}>{tx("Amount" )}<input className={inputClass} type="number" min="0.01" step="any" value={incomeAmount} onChange={(e) => setIncomeAmount(e.target.value)} required /></label>
              <label className={labelClass}>{tx('Deposit to')}<select className={inputClass} value={cashAccountId} onChange={(e) => setCashAccountId(e.target.value)} required><option value="">{tx("Select account" )}</option>{activeAccounts.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
              <div className="flex items-end"><button className={buttonClass} disabled={saving}>{tx('Record income')}</button></div>
            </form>
          </div>
        </section>
        <section className="mt-5 grid gap-5 xl:grid-cols-2">
          <div className={cardClass}>
            <h2 className="font-semibold">{tx('Monthly cash movement')}</h2>
            <div className="mt-3 overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-800"><tr><th className="p-2 text-start">{tx("Month")}</th><th className="p-2 text-end">{tx('Received')}</th><th className="p-2 text-end">{tx('Paid out')}</th><th className="p-2 text-end">{tx('Net')}</th></tr></thead><tbody>
              {[...new Set((cashbook.monthlyTotals || []).map((x: AnyRecord) => String(x.month)))].slice(0, 12).map((month: unknown) => { const monthKey = String(month); const rows = cashbook.monthlyTotals.filter((x: AnyRecord) => x.month === monthKey); const incoming = Number(rows.find((x: AnyRecord) => x.direction === "inflow")?.total || 0); const outgoing = Number(rows.find((x: AnyRecord) => x.direction === "outflow")?.total || 0); return <tr key={monthKey} className="border-t border-slate-100 dark:border-slate-800"><td className="p-2">{monthKey}</td><td className="p-2 text-end text-emerald-600">{money(incoming, settings, locale)}</td><td className="p-2 text-end text-rose-600">{money(outgoing, settings, locale)}</td><td className="p-2 text-end font-semibold">{money(incoming - outgoing, settings, locale)}</td></tr>; })}
              {!cashbook.monthlyTotals?.length && <tr><td colSpan={4} className="p-4 text-center text-slate-500">{tx('No monthly data yet.')}</td></tr>}
            </tbody></table></div>
          </div>
          <div className={cardClass}>
            <h2 className="font-semibold">{tx('Daily cash movement · last 30 days')}</h2>
            <div className="mt-3 max-h-72 overflow-auto"><table className="w-full text-sm"><thead className="sticky top-0 bg-slate-50 text-xs text-slate-500 dark:bg-slate-800"><tr><th className="p-2 text-start">{tx("Date" )}</th><th className="p-2 text-end">{tx('Received')}</th><th className="p-2 text-end">{tx('Paid out')}</th></tr></thead><tbody>
              {[...new Set((cashbook.dailyTotals || []).map((x: AnyRecord) => String(x.date)))].map((date: unknown) => { const dateKey = String(date); const rows = cashbook.dailyTotals.filter((x: AnyRecord) => x.date === dateKey); return <tr key={dateKey} className="border-t border-slate-100 dark:border-slate-800"><td className="p-2">{dateKey}</td><td className="p-2 text-end text-emerald-600">{money(Number(rows.find((x: AnyRecord) => x.direction === "inflow")?.total || 0), settings, locale)}</td><td className="p-2 text-end text-rose-600">{money(Number(rows.find((x: AnyRecord) => x.direction === "outflow")?.total || 0), settings, locale)}</td></tr>; })}
              {!cashbook.dailyTotals?.length && <tr><td colSpan={3} className="p-4 text-center text-slate-500">{tx('No daily data yet.')}</td></tr>}
            </tbody></table></div>
          </div>
        </section>

        <section className={`${cardClass} mt-5`}>
          <h2 className="font-semibold">{tx('Cashbook transactions')}</h2>
          <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[700px] text-sm"><thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-800"><tr><th className="p-3 text-start">{tx("Date" )}</th><th className="p-3 text-start">{tx('Type')}</th><th className="p-3 text-start">{tx('Reference')}</th><th className="p-3 text-start">{tx("Method" )}</th><th className="p-3 text-end">{tx("In")}</th><th className="p-3 text-end">{tx("Out")}</th><th className="p-3 text-start">{tx("Status")}</th><th className="p-3">{tx('Correction')}</th></tr></thead><tbody>
            {cashbook.transactions.map((x: AnyRecord) => <tr key={x.id} className="border-t border-slate-100 dark:border-slate-800"><td className="p-3">{x.transactionDate}</td><td className="p-3 capitalize">{x.sourceType.replaceAll("_", " ")}</td><td className="p-3">{x.reference || "—"}</td><td className="p-3">{x.paymentMethod}</td><td className="p-3 text-end text-emerald-600">{x.direction === "inflow" && x.status === "posted" ? money(x.amount, settings, locale) : "—"}</td><td className="p-3 text-end text-rose-600">{x.direction === "outflow" && x.status === "posted" ? money(x.amount, settings, locale) : "—"}</td><td className="p-3">{x.status}</td><td className="p-3">{canApprove && x.status === "posted" && x.sourceType !== "reversal" ? <button className={secondaryButton} onClick={() => void reverseCashEntry(x)}>{tx('Reverse')}</button> : "—"}</td></tr>)}
            {!cashbook.transactions.length && <tr><td colSpan={8} className="p-5 text-center text-slate-500">{tx('No cashbook entries yet.')}</td></tr>}
          </tbody></table></div>
        </section>
      </>}

      {!loading && activeTab === "settings" && <>
        <section className="grid gap-5 xl:grid-cols-2">
          <div className={cardClass}>
            <h2 className="font-semibold">{tx('Currency and document numbering')}</h2>
            <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); void submit(() => request("/api/finance/settings", { method: "PATCH", body: JSON.stringify({ currencyCode, currencyScale: Number(currencyScale), invoicePrefix, receiptPrefix }) }), tx('Finance settings saved.')); }}>
              <label className={labelClass}>{tx('Currency code')}<input className={inputClass} value={currencyCode} maxLength={3} onChange={(e) => setCurrencyCode(e.target.value.toUpperCase())} required /></label>
              <label className={labelClass}>{tx('Decimal places')}<select className={inputClass} value={currencyScale} onChange={(e) => setCurrencyScale(e.target.value)}>{[0,1,2,3,4].map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
              <label className={labelClass}>{tx('Invoice prefix')}<input className={inputClass} value={invoicePrefix} onChange={(e) => setInvoicePrefix(e.target.value.toUpperCase())} required /></label>
              <label className={labelClass}>{tx('Receipt prefix')}<input className={inputClass} value={receiptPrefix} onChange={(e) => setReceiptPrefix(e.target.value.toUpperCase())} required /></label>
              <div className="sm:col-span-2"><button className={buttonClass} disabled={saving}>{tx('Save settings')}</button></div>
            </form>
            <p className="mt-3 text-xs text-slate-500">Amounts are stored as integer minor units. Set the currency and decimal places before creating financial records; the system locks these settings after the first financial record to protect historical values.</p>
          </div>
          <div className={cardClass}>
            <h2 className="font-semibold">{tx("Create cash / bank account")}</h2>
            <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); void submit(() => post("/api/finance/accounts", { name: accountName, accountType, openingBalance }), tx('Financial account created.')); setAccountName(""); setOpeningBalance(""); }}>
              <label className={labelClass}>{tx("Account name")}<input className={inputClass} value={accountName} onChange={(e) => setAccountName(e.target.value)} required placeholder={tx('Main cash box')} /></label>
              <label className={labelClass}>{tx('Type')}<select className={inputClass} value={accountType} onChange={(e) => setAccountType(e.target.value)}><option value="cash">{tx("Cash" )}</option><option value="bank">{tx('Bank')}</option><option value="mobile_wallet">{tx('Mobile wallet')}</option></select></label>
              <label className={labelClass}>{tx('Opening balance')}<input className={inputClass} type="number" min="0" step="any" value={openingBalance} onChange={(e) => setOpeningBalance(e.target.value)} /></label>
              <div className="flex items-end"><button className={buttonClass} disabled={saving}>{tx('Add account')}</button></div>
            </form>
          </div>
        </section>
        {canApprove && <section className={`${cardClass} mt-5`}>
          <h2 className="font-semibold">{tx('Finance audit history')}</h2>
          <div className="mt-3 max-h-80 overflow-auto divide-y divide-slate-100 dark:divide-slate-800">
            {auditLogs.map((log) => <div key={log.id} className="py-2 text-sm"><div className="flex flex-wrap items-center justify-between gap-2"><span className="font-medium">{log.entityType.replaceAll("_", " ")} · {log.action.replaceAll("_", " ")}</span><span className="text-xs text-slate-500">{log.createdAt}</span></div><p className="mt-1 text-xs text-slate-500">{tx("Record")}: {log.entityId} · {tx("Actor")}: {log.actorUserId}</p>{log.details && <p className="mt-1 break-all text-xs text-slate-600 dark:text-slate-400">{log.details}</p>}</div>)}
            {!auditLogs.length && <p className="py-4 text-sm text-slate-500">{tx('No audit entries recorded yet.')}</p>}
          </div>
        </section>}

        <section className={`${cardClass} mt-5`}>
          <h2 className="font-semibold">{tx('Financial accounts')}</h2>
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">{accounts.map((account) => <div key={account.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div><p className="font-medium">{account.name}</p><p className="text-xs capitalize text-slate-500">{account.accountType.replace("_", " ")} · {account.isActive ? "Active" : "Inactive"}</p></div>
            <div className="flex items-center gap-3"><p className="font-semibold">{money(account.balance ?? account.openingBalance, settings, locale)}</p><button className={secondaryButton} onClick={() => void submit(() => request("/api/finance/accounts", { method: "PATCH", body: JSON.stringify({ id: account.id, name: account.name, isActive: !account.isActive }) }), tx('Account status updated.'))}>{account.isActive ? "Deactivate" : "Activate"}</button></div>
          </div>)}
            {!accounts.length && <p className="py-4 text-sm text-slate-500">{tx('No financial accounts configured.')}</p>}
          </div>
        </section>
      </>}

      <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>Financial actions are recorded in the school&apos;s audit trail. Issued invoices and posted payments are corrected by reversal, not deletion.</span>
        <button className={secondaryButton} onClick={() => void load()}>{tx('Refresh')}</button>
      </footer>
    </main>
  );
}
