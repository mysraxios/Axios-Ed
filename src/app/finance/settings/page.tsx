import { requirePermission } from "@/auth/session";
import { getLocale } from "@/lib/i18n/server";
import FinanceManager from "@/components/finance/FinanceManager";

export default async function FinancePage() {
  const session = await requirePermission("finance.read");
  const locale = await getLocale();
  const canApprove = session.user.schoolRole === "principal" || session.user.schoolRole === "deputy";
  return <FinanceManager initialTab="settings" locale={locale} canApprove={canApprove} />;
}
