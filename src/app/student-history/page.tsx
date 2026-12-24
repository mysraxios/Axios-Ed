import Link from "next/link";
import { redirect } from "next/navigation";
import { requireSession } from "@/auth/session";
import { getSchoolDB } from "@/db";
import { getStudentFullName } from "@/lib/student-name";
import { resultCertificates } from "@/db/schema";
import { getLocale } from "@/lib/i18n/server";
import { localeDirections, type Locale } from "@/lib/i18n/translations";

const translations: Record<Locale, Record<string, string>> = {
  en: {
    "Academic records": "Academic records",
    "Student History": "Student History",
    "Open an individual profile to review enrollment history, results, attendance, and recorded promotion decisions.": "Open an individual profile to review enrollment history, results, attendance, and recorded promotion decisions.",
    "School History": "School History",
    Graduates: "Graduates",
    "All student profiles": "All student profiles",
    "Enrolled this year": "Enrolled this year",
    "Latest decision: graduate": "Latest decision: graduate",
    "Student records": "Student records",
    "Current enrollment is checked against the active academic year. A missing enrollment alone does not mean the student graduated.": "Current enrollment is checked against the active academic year. A missing enrollment alone does not mean the student graduated.",
    "Search name, admission number, class, year, status, or certificate…": "Search name, admission number, class, year, status, or certificate…",
    "Search student history": "Search student history",
    Search: "Search",
    Clear: "Clear",
    Showing: "Showing",
    of: "of",
    students: "students",
    "Certificate counts are based on issued certificates.": "Certificate counts are based on issued certificates.",
    "No students match your search.": "No students match your search.",
    "No student records found.": "No student records found.",
    Student: "Student",
    "Admission number": "Admission number",
    "Current class": "Current class",
    "Latest academic year": "Latest academic year",
    "Lifecycle status": "Lifecycle status",
    Certificates: "Certificates",
    Action: "Action",
    Graduate: "Graduate",
    Enrolled: "Enrolled",
    "No current enrollment": "No current enrollment",
    "No current class": "No current class",
    "Not enrolled": "Not enrolled",
    Grade: "Grade",
    Decision: "Decision",
    "Certificate issued": "Certificate issued",
    Issued: "Issued",
    None: "None",
    "Open history": "Open history",
    Promoted: "Promoted",
    Retained: "Retained",
    "No promotion": "No promotion",
    "Repeat year": "Repeat year",
  },
  ar: {
    "Academic records": "السجلات الأكاديمية",
    "Student History": "سجل الطلاب",
    "Open an individual profile to review enrollment history, results, attendance, and recorded promotion decisions.": "افتح ملف الطالب لمراجعة سجل التسجيل والنتائج والحضور وقرارات الترفيع المسجلة.",
    "School History": "سجل المدرسة",
    Graduates: "الخريجون",
    "All student profiles": "إجمالي ملفات الطلاب",
    "Enrolled this year": "المسجلون هذا العام",
    "Latest decision: graduate": "آخر قرار: تخرج",
    "Student records": "سجلات الطلاب",
    "Current enrollment is checked against the active academic year. A missing enrollment alone does not mean the student graduated.": "يُراجع التسجيل الحالي وفق السنة الدراسية النشطة. عدم وجود تسجيل وحده لا يعني أن الطالب قد تخرج.",
    "Search name, admission number, class, year, status, or certificate…": "ابحث بالاسم أو رقم القيد أو الصف أو السنة أو الحالة أو الشهادة…",
    "Search student history": "ابحث في سجل الطلاب",
    Search: "بحث",
    Clear: "مسح",
    Showing: "عرض",
    of: "من",
    students: "طلاب",
    "Certificate counts are based on issued certificates.": "يعتمد عدد الشهادات على الشهادات الصادرة.",
    "No students match your search.": "لا يوجد طلاب مطابقون لبحثك.",
    "No student records found.": "لم يتم العثور على سجلات طلاب.",
    Student: "الطالب",
    "Admission number": "رقم القيد",
    "Current class": "الصف الحالي",
    "Latest academic year": "أحدث سنة دراسية",
    "Lifecycle status": "الحالة الدراسية",
    Certificates: "الشهادات",
    Action: "الإجراء",
    Graduate: "متخرج",
    Enrolled: "مسجل",
    "No current enrollment": "لا يوجد تسجيل حالي",
    "No current class": "لا يوجد صف حالي",
    "Not enrolled": "غير مسجل",
    Grade: "الصف",
    Decision: "القرار",
    "Certificate issued": "شهادة صادرة",
    Issued: "صادرة",
    None: "لا يوجد",
    "Open history": "عرض السجل",
    Promoted: "تم ترفيعه",
    Retained: "أُبقي في الصف",
    "No promotion": "لم يتم الترفيع",
    "Repeat year": "إعادة السنة الدراسية",
  },
  fr: {
    "Academic records": "Dossiers scolaires",
    "Student History": "Historique des élèves",
    "Open an individual profile to review enrollment history, results, attendance, and recorded promotion decisions.": "Ouvrez un profil pour consulter les inscriptions, les résultats, la présence et les décisions de passage enregistrées.",
    "School History": "Historique de l’école",
    Graduates: "Diplômés",
    "All student profiles": "Tous les profils d’élèves",
    "Enrolled this year": "Inscrits cette année",
    "Latest decision: graduate": "Dernière décision : diplômé",
    "Student records": "Dossiers des élèves",
    "Current enrollment is checked against the active academic year. A missing enrollment alone does not mean the student graduated.": "L’inscription actuelle est vérifiée pour l’année scolaire active. L’absence d’inscription ne signifie pas à elle seule que l’élève a obtenu son diplôme.",
    "Search name, admission number, class, year, status, or certificate…": "Rechercher par nom, numéro, classe, année, statut ou certificat…",
    "Search student history": "Rechercher dans l’historique des élèves",
    Search: "Rechercher",
    Clear: "Effacer",
    Showing: "Affichage",
    of: "sur",
    students: "élèves",
    "Certificate counts are based on issued certificates.": "Le nombre de certificats correspond aux certificats délivrés.",
    "No students match your search.": "Aucun élève ne correspond à votre recherche.",
    "No student records found.": "Aucun dossier d’élève trouvé.",
    Student: "Élève",
    "Admission number": "Numéro d’admission",
    "Current class": "Classe actuelle",
    "Latest academic year": "Dernière année scolaire",
    "Lifecycle status": "Statut scolaire",
    Certificates: "Certificats",
    Action: "Action",
    Graduate: "Diplômé",
    Enrolled: "Inscrit",
    "No current enrollment": "Aucune inscription actuelle",
    "No current class": "Aucune classe actuelle",
    "Not enrolled": "Non inscrit",
    Grade: "Niveau",
    Decision: "Décision",
    "Certificate issued": "Certificat délivré",
    Issued: "Délivré",
    None: "Aucun",
    "Open history": "Voir l’historique",
    Promoted: "Passage en classe supérieure",
    Retained: "Redoublement",
    "No promotion": "Pas de passage",
    "Repeat year": "Redoubler",
  },
};

function translate(locale: Locale, key: string) {
  return translations[locale][key] ?? translations.en[key] ?? key;
}

function getDecisionLabel(decision: string) {
  const normalized = decision.trim().toLowerCase().replaceAll("_", " ");
  if (normalized === "promote") return "Promoted";
  if (normalized === "retain" || normalized === "retained") return "Retained";
  if (normalized === "graduate") return "Graduate";
  if (normalized === "not promoted" || normalized === "not_promoted") return "No promotion";
  if (normalized === "repeat" || normalized === "repeat year") return "Repeat year";
  return decision.replaceAll("_", " ");
}

type PageProps = {
  searchParams: Promise<{ q?: string }>;
};

export default async function StudentHistoryIndexPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const query = (params.q ?? "").trim().toLocaleLowerCase();
  const locale = await getLocale();
  const t = (key: string) => translate(locale, key);
  const session = await requireSession();
  const role = session.user.schoolRole;
  if (role === "student" || role === "parent") redirect("/dashboard");

  const db = await getSchoolDB();
  const [students, activeYear, decisions, certificates] = await Promise.all([
    db.query.students.findMany({
      with: {
        enrollments: {
          with: { academicYear: true, class: true },
        },
      },
      orderBy: (student, { asc }) => asc(student.firstName),
    }),
    db.query.academicYears.findFirst({
      where: (year, { eq }) => eq(year.isActive, true),
    }),
    db.query.promotionDecisions.findMany({
      with: { academicYear: true },
    }),
    db.select().from(resultCertificates),
  ]);

  const latestDecisionByStudent = new Map<string, (typeof decisions)[number]>();
  const sortedDecisions = [...decisions].sort((a, b) => {
    const yearA = a.academicYear?.startDate ?? "";
    const yearB = b.academicYear?.startDate ?? "";
    return yearB.localeCompare(yearA) || (b.createdAt ?? "").localeCompare(a.createdAt ?? "");
  });
  for (const decision of sortedDecisions) {
    if (!latestDecisionByStudent.has(decision.studentId)) latestDecisionByStudent.set(decision.studentId, decision);
  }

  const rows = students.map((student) => {
    const enrollment = student.enrollments.find((item) => item.academicYearId === activeYear?.id);
    const latestDecision = latestDecisionByStudent.get(student.id);
    const decision = latestDecision?.finalDecision.trim().toLowerCase();
    const lifecycle = decision === "graduate"
      ? "Graduate"
      : enrollment
        ? "Enrolled"
        : latestDecision
          ? latestDecision.finalDecision.replaceAll("_", " ")
          : "No current enrollment";
    const certificateCount = certificates.filter((certificate) =>
      student.enrollments.some((item) => item.id === certificate.enrollmentId),
    ).length;
    return { student, enrollment, latestDecision, lifecycle, certificateCount };
  });

  const filteredRows = query
    ? rows.filter(({ student, enrollment, latestDecision, lifecycle, certificateCount }) =>
        [
          getStudentFullName(student),
          student.admissionNumber,
          enrollment?.class.name,
          lifecycle,
          t(getDecisionLabel(lifecycle)),
          latestDecision?.finalDecision,
          latestDecision ? t(getDecisionLabel(latestDecision.finalDecision)) : "",
          student.enrollments.map((item) => item.academicYear?.name).join(" "),
          String(certificateCount),
          certificateCount > 0 ? t("Certificate issued") : t("None"),
        ].some((value) => value?.toLocaleLowerCase().includes(query)),
      )
    : rows;
  const sortedRows = [...filteredRows].sort((a, b) => {
    const gradeOrder =
      (a.enrollment?.class.gradeLevel ?? Number.POSITIVE_INFINITY) -
      (b.enrollment?.class.gradeLevel ?? Number.POSITIVE_INFINITY);
    return (
      gradeOrder ||
      (a.enrollment?.class.name ?? "").localeCompare(
        b.enrollment?.class.name ?? "",
        locale,
      ) ||
      getStudentFullName(a.student).localeCompare(
        getStudentFullName(b.student),
        locale,
      )
    );
  });
  type HistoryRow = (typeof rows)[number];
  const groupedRows = Array.from(
    sortedRows.reduce(
      (groups, row) => {
        const key = row.enrollment?.class.id ?? "no-current-class";
        const group = groups.get(key);
        if (group) {
          group.rows.push(row);
        } else {
          groups.set(key, {
            className: row.enrollment?.class.name ?? t("No current class"),
            gradeLevel: row.enrollment?.class.gradeLevel ?? null,
            rows: [row],
          });
        }
        return groups;
      },
      new Map<
        string,
        { className: string; gradeLevel: number | null; rows: HistoryRow[] }
      >(),
    ).values(),
  );

  return (
    <main dir={localeDirections[locale]} className="min-h-dvh bg-slate-50 px-4 py-6 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-7xl space-y-6">
        <header className="flex flex-col gap-5 rounded-3xl border border-blue-100 bg-gradient-to-br from-white via-white to-blue-50 p-5 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-blue-950/30 sm:p-7 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700 dark:text-blue-300">{t("Academic records")}</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 dark:text-white">{t("Student History")}</h1>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{t("Open an individual profile to review enrollment history, results, attendance, and recorded promotion decisions.")}</p>
          </div>
          <nav aria-label={t("Academic records")} className="flex flex-wrap gap-2">
            <Link href="/school-history" className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">{t("School History")}</Link>
            <Link href="/graduates" className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">{t("Graduates")}</Link>
          </nav>
        </header>

        <section aria-label={t("Student records")} className="grid gap-3 sm:grid-cols-3">
          {[
            { label: "All student profiles", value: rows.length, tone: "blue" },
            { label: "Enrolled this year", value: rows.filter((row) => row.enrollment).length, tone: "emerald" },
            { label: "Latest decision: graduate", value: rows.filter((row) => row.latestDecision?.finalDecision.trim().toLowerCase() === "graduate").length, tone: "violet" },
          ].map((item) => (
            <article key={item.label} className={`rounded-2xl border p-5 shadow-sm ${item.tone === "blue" ? "border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950/40" : item.tone === "emerald" ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30" : "border-violet-200 bg-violet-50 dark:border-violet-900 dark:bg-violet-950/30"}`}>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{t(item.label)}</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-slate-950 dark:text-white">{new Intl.NumberFormat(locale).format(item.value)}</p>
            </article>
          ))}
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 p-5 dark:border-slate-800 sm:p-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
              <h2 className="text-lg font-bold text-slate-950 dark:text-white">{t("Student records")}</h2>
              <p aria-live="polite" className="text-sm font-semibold text-blue-700 dark:text-blue-300">
                {t("Showing")} {new Intl.NumberFormat(locale).format(filteredRows.length)} {t("of")} {new Intl.NumberFormat(locale).format(rows.length)} {t("students")}
              </p>
            </div>
            <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-600 dark:text-slate-400">{t("Current enrollment is checked against the active academic year. A missing enrollment alone does not mean the student graduated.")}</p>
            <form method="get" className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input
                name="q"
                defaultValue={params.q ?? ""}
                type="search"
                placeholder={t("Search name, admission number, class, year, status, or certificate…")}
                aria-label={t("Search student history")}
                className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-500 focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-400"
              />
              <button type="submit" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white transition hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/25">
                {t("Search")}
              </button>
              {query && (
                <Link href="/student-history" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
                  {t("Clear")}
                </Link>
              )}
            </form>
            <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">{t("Certificate counts are based on issued certificates.")}</p>
          </div>

          {groupedRows.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-600 dark:text-slate-400">
              {t(query ? "No students match your search." : "No student records found.")}
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[980px] text-start text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                    <tr>
                      <th scope="col" className="px-5 py-3 font-semibold">{t("Student")}</th>
                      <th scope="col" className="px-5 py-3 font-semibold">{t("Admission number")}</th>
                      <th scope="col" className="px-5 py-3 font-semibold">{t("Current class")}</th>
                      <th scope="col" className="px-5 py-3 font-semibold">{t("Latest academic year")}</th>
                      <th scope="col" className="px-5 py-3 font-semibold">{t("Lifecycle status")}</th>
                      <th scope="col" className="px-5 py-3 font-semibold">{t("Certificates")}</th>
                      <th scope="col" className="px-5 py-3 text-end font-semibold">{t("Action")}</th>
                    </tr>
                  </thead>
                  {groupedRows.map((group) => (
                    <tbody key={`${group.gradeLevel ?? "none"}-${group.className}`} className="divide-y divide-slate-100 dark:divide-slate-800">
                      <tr className="bg-blue-50/80 dark:bg-blue-950/30">
                        <th colSpan={7} scope="rowgroup" className="border-y border-blue-100 px-5 py-3 text-start text-sm font-bold text-blue-900 dark:border-blue-900 dark:text-blue-200">
                          <span>{group.gradeLevel === null ? group.className : `${t("Grade")} ${group.gradeLevel} · ${group.className}`}</span>
                          <span className="ms-2 rounded-full bg-white/80 px-2.5 py-1 text-xs font-semibold tabular-nums text-blue-800 dark:bg-slate-900 dark:text-blue-200">{new Intl.NumberFormat(locale).format(group.rows.length)}</span>
                        </th>
                      </tr>
                      {group.rows.map(({ student, enrollment, latestDecision, lifecycle, certificateCount }) => {
                        const latestEnrollment = [...student.enrollments].sort((a, b) => (b.academicYear?.startDate ?? "").localeCompare(a.academicYear?.startDate ?? ""))[0];
                        const isGraduate = lifecycle.toLowerCase() === "graduate";
                        const lifecycleClass = isGraduate
                          ? "bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200"
                          : enrollment
                            ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
                            : "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200";
                        return (
                          <tr key={student.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
                            <td className="px-5 py-4 font-semibold text-slate-900 dark:text-white">{getStudentFullName(student)}</td>
                            <td className="px-5 py-4 text-slate-700 dark:text-slate-300">{student.admissionNumber}</td>
                            <td className="px-5 py-4">{enrollment?.class.name ?? t("Not enrolled")}</td>
                            <td className="px-5 py-4">{latestEnrollment?.academicYear?.name ?? "—"}</td>
                            <td className="px-5 py-4">
                              <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${lifecycleClass}`}>{t(getDecisionLabel(lifecycle))}</span>
                              {latestDecision && <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{t("Decision")}: {t(getDecisionLabel(latestDecision.finalDecision))}</p>}
                            </td>
                            <td className="px-5 py-4">
                              {certificateCount > 0
                                ? <span className="inline-flex rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-900 dark:bg-blue-950 dark:text-blue-200">{new Intl.NumberFormat(locale).format(certificateCount)} {t("Issued")}</span>
                                : <span className="text-slate-600 dark:text-slate-400">{t("None")}</span>}
                            </td>
                            <td className="px-5 py-4 text-end">
                              <Link href={`/students/${student.id}`} className="inline-flex min-h-10 items-center rounded-lg bg-blue-700 px-3 text-xs font-semibold text-white transition hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/25">{t("Open history")}</Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  ))}
                </table>
              </div>

              <div className="space-y-4 p-4 md:hidden">
                {groupedRows.map((group) => (
                  <section key={`${group.gradeLevel ?? "none"}-${group.className}`} aria-label={group.gradeLevel === null ? group.className : `${t("Grade")} ${group.gradeLevel} ${group.className}`}>
                    <h3 className="mb-2 flex items-center justify-between gap-3 rounded-xl bg-blue-50 px-4 py-3 text-sm font-bold text-blue-900 dark:bg-blue-950/50 dark:text-blue-200">
                      <span>{group.gradeLevel === null ? group.className : `${t("Grade")} ${group.gradeLevel} · ${group.className}`}</span>
                      <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs tabular-nums dark:bg-slate-900">{new Intl.NumberFormat(locale).format(group.rows.length)}</span>
                    </h3>
                    <div className="space-y-3">
                      {group.rows.map(({ student, enrollment, latestDecision, lifecycle, certificateCount }) => {
                        const latestEnrollment = [...student.enrollments].sort((a, b) => (b.academicYear?.startDate ?? "").localeCompare(a.academicYear?.startDate ?? ""))[0];
                        const isGraduate = lifecycle.toLowerCase() === "graduate";
                        const lifecycleClass = isGraduate
                          ? "bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200"
                          : enrollment
                            ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
                            : "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200";
                        return (
                          <article key={student.id} className="rounded-xl border border-slate-200 border-s-4 border-s-blue-500 bg-white p-4 shadow-sm dark:border-slate-700 dark:border-s-blue-400 dark:bg-slate-900">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h4 className="break-words font-bold text-slate-950 dark:text-white">{getStudentFullName(student)}</h4>
                                <p className="mt-1 break-all text-xs text-slate-600 dark:text-slate-400">{student.admissionNumber}</p>
                              </div>
                              <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${lifecycleClass}`}>{t(getDecisionLabel(lifecycle))}</span>
                            </div>
                            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                              <div>
                                <dt className="text-xs font-medium text-slate-600 dark:text-slate-400">{t("Latest academic year")}</dt>
                                <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">{latestEnrollment?.academicYear?.name ?? "—"}</dd>
                              </div>
                              <div>
                                <dt className="text-xs font-medium text-slate-600 dark:text-slate-400">{t("Certificates")}</dt>
                                <dd className="mt-1 font-medium text-slate-900 dark:text-slate-100">{certificateCount > 0 ? `${new Intl.NumberFormat(locale).format(certificateCount)} ${t("Issued")}` : t("None")}</dd>
                              </div>
                            </dl>
                            {latestDecision && <p className="mt-3 text-xs text-slate-600 dark:text-slate-400">{t("Decision")}: {t(getDecisionLabel(latestDecision.finalDecision))}</p>}
                            <Link href={`/students/${student.id}`} className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white transition hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/25">{t("Open history")}</Link>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
