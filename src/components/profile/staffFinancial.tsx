"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/providers/LanguageProvider";

type Report = {
  currencyCode: string;
  currencyScale: number;
  summary: { totalDue: number; totalPaid: number; outstanding: number };
  salaryItems: Array<{
    id: string;
    year: number | null;
    month: number | null;
    basicSalary: number;
    allowances: number;
    deductions: number;
    due: number;
    paid: number;
    balance: number;
    payments: Array<{
      id: string;
      amount: number;
      paidAt: string;
      paymentMethod: string;
      reference: string | null;
    }>;
  }>;

  advances: Array<{
    id: string;
    amount: number;
    issuedAt: string;
    purpose: string | null;
    repaid: number;
    balance: number;
  }>;
};

export default function StaffFinancialReport({ userId }: { userId: string }) {
  const { locale, direction } = useLanguage();
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");

  const labels =
    locale === "ar"
      ? {
          title: "التقرير المالي والمرتبات",
          due: "إجمالي المستحق",
          paid: "إجمالي المدفوع",
          balance: "المتبقي",
          period: "الفترة",
          basic: "الراتب الأساسي",
          allowances: "البدلات",
          deductions: "الاستقطاعات",
          noData: "لا توجد سجلات مرتبات حتى الآن",
          print: "طباعة كشف المرتب",
          advances: "السلف",
          advanceBalance: "المتبقي من السلفة",
        }
      : locale === "fr"
        ? {
            title: "Rapport financier et salaires",
            due: "Total dû",
            paid: "Total payé",
            balance: "Solde restant",
            period: "Période",
            basic: "Salaire de base",
            allowances: "Indemnités",
            deductions: "Retenues",
            noData: "Aucun salaire enregistré",
            print: "Imprimer le relevé de salaire",
            advances: "Avances",
            advanceBalance: "Solde de l'avance",
            history: "Historique des paiements",
            receipt: "Reçu",
            date: "Date",
            method: "Mode",
            amount: "Montant",
          }
        : {
            title: "Financial and salary report",
            due: "Total due",
            paid: "Total paid",
            balance: "Outstanding",
            period: "Period",
            basic: "Basic salary",
            allowances: "Allowances",
            deductions: "Deductions",
            noData: "No salary records yet",
            print: "Print salary statement",
            advances: "Advances",
            advanceBalance: "Advance balance",
            history: "Payment history",
            receipt: "Receipt",
            date: "Date",
            method: "Method",
            amount: "Amount",

           
          };

  useEffect(() => {
    let active = true;
    fetch(`/api/finance/staff/${encodeURIComponent(userId)}`, {
      cache: "no-store",
    })
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok)
          throw new Error(body.error || "Unable to load salary report.");
        return body as Report;
      })
      .then((body) => {
        if (active) setReport(body);
      })
      .catch((reason) => {
        if (active)
          setError(
            reason instanceof Error
              ? reason.message
              : "Unable to load salary report.",
          );
      });
    return () => {
      active = false;
    };
  }, [userId]);

  if (!report && !error)
    return (
      <section
        className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
        dir={direction}
      >
        {locale === "ar"
          ? "جارٍ تحميل التقرير المالي…"
          : locale === "fr"
            ? "Chargement du rapport financier…"
            : "Loading financial report…"}
      </section>
    );
  if (error || !report) return null;

  const money = (amount: number) =>
    `${new Intl.NumberFormat(locale === "ar" ? "ar" : locale === "fr" ? "fr-FR" : "en", { minimumFractionDigits: report.currencyScale, maximumFractionDigits: report.currencyScale }).format((Number(amount) || 0) / 10 ** report.currencyScale)} ${report.currencyCode}`;

  return (
    <section
      className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6"
      dir={direction}
      aria-labelledby="staff-financial-report-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="staff-financial-report-heading"
          className="text-lg font-bold text-slate-900 dark:text-white"
        >
          {labels.title}
        </h2>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {labels.print}
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          [labels.due, report.summary.totalDue],
          [labels.paid, report.summary.totalPaid],
          [labels.balance, report.summary.outstanding],
        ].map(([label, amount]) => (
          <article
            key={String(label)}
            className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800"
          >
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {label}
            </p>
            <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
              {money(Number(amount))}
            </p>
          </article>
        ))}
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="w-full min-w-[650px] text-sm">
          <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
            <tr>
              <th className="p-3 text-start">{labels.period}</th>
              <th className="p-3 text-end">{labels.basic}</th>
              <th className="p-3 text-end">{labels.allowances}</th>
              <th className="p-3 text-end">{labels.deductions}</th>
              <th className="p-3 text-end">{labels.due}</th>
              <th className="p-3 text-end">{labels.paid}</th>
            </tr>
          </thead>
          <tbody>
            {report.salaryItems.map((item) => (
              <tr
                key={item.id}
                className="border-t border-slate-200 dark:border-slate-800"
              >
                <td className="p-3">
                  {item.year}-{String(item.month).padStart(2, "0")}
                </td>
                <td className="p-3 text-end">{money(item.basicSalary)}</td>
                <td className="p-3 text-end">{money(item.allowances)}</td>
                <td className="p-3 text-end">{money(item.deductions)}</td>
                <td className="p-3 text-end font-semibold">
                  {money(item.due)}
                </td>
                <td className="p-3 text-end">{money(item.paid)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!report.salaryItems.length && (
          <p className="p-4 text-center text-sm text-slate-500 dark:text-slate-400">
            {labels.noData}
          </p>
        )}
      </div>
      <div className="space-y-2">
        <h3 className="font-semibold text-slate-900 dark:text-white">
          {labels.history}
        </h3>
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800">
              <tr>
                <th className="p-3 text-start">{labels.receipt}</th>
                <th className="p-3 text-start">{labels.date}</th>
                <th className="p-3 text-start">{labels.method}</th>
                <th className="p-3 text-end">{labels.amount}</th>
              </tr>
            </thead>
            <tbody>
              {report.salaryItems
                .flatMap((item) => item.payments)
                .map((payment) => (
                  <tr
                    key={payment.id}
                    className="border-t border-slate-200 dark:border-slate-800"
                  >
                    <td className="p-3">{payment.reference || "—"}</td>
                    <td className="p-3">{payment.paidAt}</td>
                    <td className="p-3">{payment.paymentMethod}</td>
                    <td className="p-3 text-end font-semibold">
                      {money(payment.amount)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
      {report.advances.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-semibold text-slate-900 dark:text-white">
            {labels.advances}
          </h3>
          {report.advances.map((advance) => (
            <div
              key={advance.id}
              className="flex flex-wrap justify-between gap-2 rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800"
            >
              <span>{advance.purpose || advance.issuedAt}</span>
              <span className="font-semibold">
                {labels.advanceBalance}: {money(advance.balance)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
