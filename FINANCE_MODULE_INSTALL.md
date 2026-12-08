# TASEETY Finance Module — Installation and Verification

This patch adds a lightweight, school-tenant accounting module to the supplied source tree.

## What is included

- Student fee categories and fee structures scoped to academic year and optional class.
- Batch invoice generation with duplicate protection; individual invoices for extra charges.
- Discounts and full exemptions, invoice balances, partial/installment payments, payment allocations, payment history, and printable receipts.
- Effective-dated staff salary structures with basic salary, recurring allowances/deductions, one-time payroll adjustments (including absence deductions), monthly payroll snapshots, approval, partial salary payments, staff advances, and payroll-based advance repayments.
- Other income, expense categories, expenses, cash/bank/mobile-wallet accounts, opening balances, account balances, daily and monthly cash movement reports.
- Append-only cashbook movement records, reversal transactions, and finance audit history.
- Finance permissions and a dedicated `accountant` staff role. Only the principal can assign the accountant role. Accountants can manage finance but cannot approve payroll or reverse posted transactions. Principal/deputy retain oversight and approval rights.
- School-specific database schema and migration `0009_finance_module`.

## Important implementation decisions

- All amounts are stored as integer minor units. The default currency is `SDG` with two decimal places, but the principal/accountant can set the correct currency and scale before entering any financial records.
- Currency and decimal scale become locked once a financial record or account exists. This prevents historical amounts from silently changing meaning.
- Invoices are obligations; only received payments count as collected income.
- Partial payments are allocated to issued invoices. The invoice total is not overwritten when a payment is received.
- Issued invoices, posted payments, payroll payments, expenses, and income are not deleted. Corrections are recorded as reversals with a reason and audit entry.
- Salary structures are effective-dated. Each generated payroll item stores a snapshot so later salary changes do not rewrite previous payroll.
- Payroll is monthly. The accountant can prepare and manage a draft; principal/deputy approval is required before salary payments can be posted.
- This is operational school accounting and cashbook reporting, not a full double-entry general ledger.

## Apply to the project

1. Make a backup of the project folder and every school database before applying the patch.
2. Extract this ZIP into the project root (the directory containing `package.json`) and allow the included paths to merge/overwrite.
3. Do not replace `.env.local`, `central.db`, any `databases/*.db` file, or the installed application's data.
4. Run `npm run typecheck`.
5. Run the existing test suite with `npm test`.
6. Start the development app on the port you normally use. The first authenticated request to each school database will apply migration `0009_finance_module` through the existing `runSchoolMigrations` mechanism.
7. Sign in as principal and open Finance → Settings. Set the correct currency and decimal places first, then create at least one cash or bank account with its opening balance.
8. Add an accountant from Settings → Users → Add Staff User. The accountant role is assignable by the principal only. The new account follows the existing staff provisioning and forced-password-change flow.
9. Configure fee categories and fee structures, then generate invoices for the active academic year.
10. Configure staff salary structures before generating a monthly payroll period.

## Migration safety

- The patch does not contain or replace any school database file.
- Migration `0009_finance_module.sql` only creates new finance tables and indexes; it does not alter or delete existing academic, student, staff, attendance, or certificate records.
- The migration SQL was executed in an isolated in-memory SQLite database after applying the supplied migrations `0000` through `0008`; `PRAGMA foreign_key_check` returned no violations.
- The new Drizzle snapshot and journal entry are included so later Drizzle migration generation has a baseline.

## Verification status and limits

- TypeScript/TSX syntax transpilation was checked for every TypeScript file in this patch with zero syntax diagnostics.
- The full project typecheck, Next.js production build, route integration tests, and browser workflow have **not** been run in this environment because the supplied ZIP does not include `node_modules` and this environment is not the user's running application.
- Do not treat the module as production-verified until `npm run typecheck`, `npm test`, and the manual finance workflows above pass in the actual project workspace.
