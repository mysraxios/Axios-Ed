"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import ReactECharts from "echarts-for-react";

import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  Clock3,
  Download,
  FileBarChart,
  FileText,
  GraduationCap,
  LayoutDashboard,
  RefreshCw,
  Search,
  ShieldAlert,
  TrendingUp,
  Users,
  UserX,
  XCircle,
} from "lucide-react";

import type { Locale } from "@/lib/i18n/translations";

// ======================================================
// Types
// ======================================================

type AcademicYear = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
};

type StudentResult = {
  enrollmentId: string;
  studentId: string;
  studentName: string;
  earned: number;
  possible: number;
  percentage: number | null;
  completedSubjects: number;
  requiredSubjects: number;
  missingExams: string[];
  missingGrades: string[];
  complete: boolean;
};

type SubjectPerformance = {
  subjectId: string;
  subjectName: string;
  average: number | null;
  completed: number;
  missingExam: boolean;
};

type AttendanceRegister = {
  source: string;
  summary: {
    total: number;
    present: number;
    absent: number;
    late: number;
    excused: number;
  };
  rate: number | null;
  available: boolean;
};

type OverviewData = {
  class: {
    id: string;
    name: string;
    gradeLevel: number;
  };
  academicYear: AcademicYear;
  students: {
    total: number;
    results: StudentResult[];
  };
  academicPerformance: {
    average: number | null;
    completedStudents: number;
    incompleteStudents: number;
    subjects: SubjectPerformance[];
  };
  // Subject attendance (class attendance recorded by subject teachers)
  attendance: AttendanceRegister;
  // School-day register
  dailyAttendance: AttendanceRegister;
  // Timetable-session attendance
  sessionAttendance: AttendanceRegister;
  assessments: {
    finalExams: number;
    tests: number;
    finalGrades: number;
    testGrades: number;
  };
  promotion: {
    decided: number;
    promoted: number;
    retained: number;
    graduated: number;
    pending: number;
    successRate: number | null;
  };
  generatedAt: string;
};

type Props = {
  classId: string;
  className: string;
  gradeLevel: number;
  academicYears: AcademicYear[];
  initialAcademicYearId: string;
  locale: Locale;
};

type TabId =
  | "overview"
  | "academic"
  | "attendance"
  | "students"
  | "assessments"
  | "promotion"
  | "operations";

// ======================================================
// Translations
// ======================================================

const translations = {
  en: {
    overview: "Overview",
    academic: "Academic performance",
    attendance: "Attendance",
    students: "Students",
    assessments: "Assessments",
    promotion: "Promotion",
    operations: "Class operations",
    class: "Class",
    grade: "Grade",
    academicYear: "Academic year",
    refresh: "Refresh data",
    lastUpdated: "Last updated",
    totalStudents: "Total students",
    academicAverage: "Academic average",
    attendanceRate: "Attendance rate",
    incompleteResults: "Incomplete results",
    promotionRate: "Promotion rate",
    completed: "Completed",
    incomplete: "Incomplete",
    studentsWithResults: "Students with complete results",
    subjectPerformance: "Subject performance",
    subject: "Subject",
    average: "Average",
    recorded: "Recorded",
    noExam: "No final exam",
    studentPerformance: "Student performance",
    student: "Student",
    score: "Score",
    progress: "Progress",
    status: "Status",
    complete: "Complete",
    pending: "Incomplete",
    searchStudents: "Search students...",
    allStudents: "All students",
    topPerformers: "Top performers",
    needsAttention: "Needs attention",
    noStudents: "No students found",
    noData: "No data available",
    noDataDescription:
      "There are not enough records to calculate this indicator.",
    attendanceSummary: "Attendance summary",
    present: "Present",
    absent: "Absent",
    late: "Late",
    excused: "Excused",
    totalRecords: "Total records",
    attendanceNote:
      "Daily attendance is the school-day register. Class attendance (by subject and by timetable session) is shown separately and is never added to it.",
    classAttendanceSubject: "Class attendance · by subject",
    classAttendanceSessions: "Class attendance · timetable sessions",
    assessmentsOverview: "Assessment overview",
    finalExams: "Final exams",
    tests: "Tests",
    finalGrades: "Final grades",
    testGrades: "Test grades",
    promotionSummary: "Promotion decisions",
    promoted: "Promoted",
    retained: "Retained",
    graduated: "Graduated",
    pendingDecisions: "Pending decisions",
    noDecisions: "No final promotion decisions recorded.",
    classTimetable: "Class timetable",
    timetableDescription:
      "Open the timetable module to view the class schedule.",
    openTimetable: "Open timetable",
    attendanceRegister: "Attendance register",
    openAttendance: "Open attendance",
    examsManagement: "Exams management",
    openExams: "Open exams",
    testsManagement: "Tests management",
    openTests: "Open tests",
    resultsReports: "Results and reports",
    openResults: "Open results",
    openReports: "Open reports",
    academicSubjects: "Academic subjects",
    enrolledStudents: "Enrolled students",
    noAcademicYear: "No academic year available",
    loadError: "Could not load class data.",
    retry: "Try again",
    loading: "Loading class data...",
    gradeLabel: "Grade",
    all: "All",
    exportNote: "Use the reports module to generate official reports.",
    source: "Data source",
    dailyAttendance: "Daily attendance",
    finalResultBasis: "Final exam results",
    noFinalResults: "No final results are available for this class and year.",
    averageUnavailable: "Not available",
    viewProfile: "View profile",
    classIdentity: "CLASS PROFILE",
    academicSnapshot: "Academic snapshot",
    studentsCount: "students",
    noSubjects: "No core subjects configured for this class.",
    noAttendance: "No attendance records have been entered.",
    passReference:
      "Promotion uses the configured system rules, including the 50% threshold for core subjects.",
  },
  ar: {
    overview: "نظرة عامة",
    academic: "الأداء الأكاديمي",
    attendance: "الحضور والغياب",
    students: "الطلاب",
    assessments: "الاختبارات والامتحانات",
    promotion: "الترفيع والنتائج النهائية",
    operations: "إدارة الفصل",
    class: "الفصل",
    grade: "الصف الدراسي",
    academicYear: "السنة الدراسية",
    refresh: "تحديث البيانات",
    lastUpdated: "آخر تحديث",
    totalStudents: "إجمالي الطلاب",
    academicAverage: "المتوسط الأكاديمي",
    attendanceRate: "نسبة الحضور",
    incompleteResults: "نتائج غير مكتملة",
    promotionRate: "نسبة الترفيع",
    completed: "مكتملة",
    incomplete: "غير مكتملة",
    studentsWithResults: "طلاب بنتائج مكتملة",
    subjectPerformance: "أداء المواد الدراسية",
    subject: "المادة",
    average: "المتوسط",
    recorded: "المسجل",
    noExam: "لا يوجد امتحان نهائي",
    studentPerformance: "أداء الطلاب",
    student: "الطالب",
    score: "الدرجة",
    progress: "الإنجاز",
    status: "الحالة",
    complete: "مكتملة",
    pending: "غير مكتملة",
    searchStudents: "ابحث عن طالب...",
    allStudents: "كل الطلاب",
    topPerformers: "الأعلى أداءً",
    needsAttention: "يحتاجون متابعة",
    noStudents: "لا يوجد طلاب مطابقون",
    noData: "لا توجد بيانات",
    noDataDescription: "لا توجد سجلات كافية لحساب هذا المؤشر.",
    attendanceSummary: "ملخص الحضور",
    present: "حاضر",
    absent: "غائب",
    late: "متأخر",
    excused: "مستأذن",
    totalRecords: "إجمالي السجلات",
    attendanceNote:
      "الحضور اليومي هو سجل اليوم الدراسي. أما حضور الحصص (حسب المادة وحسب حصص الجدول) فيُعرض بشكل منفصل ولا يُضاف إليه أبدًا.",
    classAttendanceSubject: "حضور الحصص · حسب المادة",
    classAttendanceSessions: "حضور الحصص · حصص الجدول",
    assessmentsOverview: "ملخص التقييمات",
    finalExams: "الامتحانات النهائية",
    tests: "الاختبارات",
    finalGrades: "درجات الامتحانات",
    testGrades: "درجات الاختبارات",
    promotionSummary: "قرارات الترفيع",
    promoted: "تم ترفيعهم",
    retained: "باقون للإعادة",
    graduated: "متخرجون",
    pendingDecisions: "قرارات معلقة",
    noDecisions: "لا توجد قرارات ترفيع نهائية مسجلة.",
    classTimetable: "الجدول الدراسي",
    timetableDescription: "افتح وحدة الجدول للاطلاع على جدول حصص هذا الفصل.",
    openTimetable: "فتح الجدول",
    attendanceRegister: "سجل الحضور",
    openAttendance: "فتح الحضور",
    examsManagement: "إدارة الامتحانات",
    openExams: "فتح الامتحانات",
    testsManagement: "إدارة الاختبارات",
    openTests: "فتح الاختبارات",
    resultsReports: "النتائج والتقارير",
    openResults: "فتح النتائج",
    openReports: "فتح التقارير",
    academicSubjects: "المواد الدراسية",
    enrolledStudents: "الطلاب المسجلون",
    noAcademicYear: "لا توجد سنة دراسية",
    loadError: "تعذر تحميل بيانات الفصل.",
    retry: "إعادة المحاولة",
    loading: "جارٍ تحميل بيانات الفصل...",
    gradeLabel: "الصف",
    all: "الكل",
    exportNote: "استخدم وحدة التقارير لإنشاء التقارير الرسمية.",
    source: "مصدر البيانات",
    dailyAttendance: "الحضور اليومي",
    finalResultBasis: "نتائج الامتحانات النهائية",
    noFinalResults: "لا توجد نتائج نهائية متاحة لهذا الفصل في هذه السنة.",
    averageUnavailable: "غير متاح",
    viewProfile: "عرض الملف",
    classIdentity: "ملف الفصل",
    academicSnapshot: "الملخص الأكاديمي",
    studentsCount: "طالب",
    noSubjects: "لم يتم إعداد مواد أساسية لهذا الفصل.",
    noAttendance: "لم يتم تسجيل الحضور بعد.",
    passReference:
      "يعتمد الترفيع على قواعد النظام المعتمدة، ومنها حد 50% للمواد الأساسية.",
  },
  fr: {
    overview: "Vue d'ensemble",
    academic: "Performance académique",
    attendance: "Présence",
    students: "Élèves",
    assessments: "Évaluations",
    promotion: "Passage",
    operations: "Gestion de classe",
    class: "Classe",
    grade: "Niveau",
    academicYear: "Année scolaire",
    refresh: "Actualiser",
    lastUpdated: "Dernière mise à jour",
    totalStudents: "Total des élèves",
    academicAverage: "Moyenne académique",
    attendanceRate: "Taux de présence",
    incompleteResults: "Résultats incomplets",
    promotionRate: "Taux de passage",
    completed: "Terminés",
    incomplete: "Incomplets",
    studentsWithResults: "Élèves avec résultats complets",
    subjectPerformance: "Performance par matière",
    subject: "Matière",
    average: "Moyenne",
    recorded: "Enregistré",
    noExam: "Aucun examen final",
    studentPerformance: "Résultats des élèves",
    student: "Élève",
    score: "Score",
    progress: "Progression",
    status: "Statut",
    complete: "Complet",
    pending: "Incomplet",
    searchStudents: "Rechercher un élève...",
    allStudents: "Tous les élèves",
    topPerformers: "Meilleurs résultats",
    needsAttention: "À suivre",
    noStudents: "Aucun élève trouvé",
    noData: "Aucune donnée",
    noDataDescription: "Données insuffisantes pour calculer cet indicateur.",
    attendanceSummary: "Résumé des présences",
    present: "Présent",
    absent: "Absent",
    late: "En retard",
    excused: "Excusé",
    totalRecords: "Total des entrées",
    attendanceNote:
      "La présence quotidienne est le registre de la journée scolaire. La présence en cours (par matière et par séance) est affichée séparément et ne s'y ajoute jamais.",
    classAttendanceSubject: "Présence en cours · par matière",
    classAttendanceSessions: "Présence en cours · séances de l'emploi du temps",
    assessmentsOverview: "Résumé des évaluations",
    finalExams: "Examens finaux",
    tests: "Tests",
    finalGrades: "Notes finales",
    testGrades: "Notes des tests",
    promotionSummary: "Décisions de passage",
    promoted: "Admis",
    retained: "Redoublants",
    graduated: "Diplômés",
    pendingDecisions: "En attente",
    noDecisions: "Aucune décision finale enregistrée.",
    classTimetable: "Emploi du temps",
    timetableDescription: "Ouvrez le module pour consulter l'emploi du temps.",
    openTimetable: "Ouvrir l'emploi du temps",
    attendanceRegister: "Registre des présences",
    openAttendance: "Ouvrir les présences",
    examsManagement: "Gestion des examens",
    openExams: "Ouvrir les examens",
    testsManagement: "Gestion des tests",
    openTests: "Ouvrir les tests",
    resultsReports: "Résultats et rapports",
    openResults: "Ouvrir les résultats",
    openReports: "Ouvrir les rapports",
    academicSubjects: "Matières",
    enrolledStudents: "Élèves inscrits",
    noAcademicYear: "Aucune année scolaire",
    loadError: "Impossible de charger les données.",
    retry: "Réessayer",
    loading: "Chargement des données...",
    gradeLabel: "Niveau",
    all: "Tous",
    exportNote: "Utilisez le module de rapports pour les documents officiels.",
    source: "Source des données",
    dailyAttendance: "Présence quotidienne",
    finalResultBasis: "Résultats des examens finaux",
    noFinalResults: "Aucun résultat final disponible.",
    averageUnavailable: "Indisponible",
    viewProfile: "Voir le profil",
    classIdentity: "PROFIL DE CLASSE",
    academicSnapshot: "Aperçu académique",
    studentsCount: "élèves",
    noSubjects: "Aucune matière principale configurée.",
    noAttendance: "Aucune présence enregistrée.",
    passReference:
      "Le passage suit les règles du système, y compris le seuil de 50 % pour les matières principales.",
  },
} as const;

// ======================================================
// Helpers
// ======================================================

const numberFormat = (value: number, locale: Locale) =>
  new Intl.NumberFormat(
    locale === "ar" ? "ar" : locale === "fr" ? "fr-FR" : "en-US",
    { maximumFractionDigits: 1 },
  ).format(value);

function percent(value: number | null, locale: Locale) {
  if (value === null || !Number.isFinite(value)) return "—";
  return `${numberFormat(value, locale)}%`;
}

function dateFormat(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(
    locale === "ar" ? "ar" : locale === "fr" ? "fr-FR" : "en-US",
    { year: "numeric", month: "short", day: "numeric" },
  ).format(new Date(value));
}

function cx(...values: Array<string | false | null | undefined>) {
  return values.filter(Boolean).join(" ");
}

// ======================================================
// Reusable UI
// ======================================================

function Panel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cx(
        "min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm",
        "dark:border-slate-800 dark:bg-slate-900",
        className,
      )}
    >
      {children}
    </section>
  );
}

function PanelHeading({
  title,
  subtitle,
  icon: Icon,
  action,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ElementType;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-4 py-4 dark:border-slate-800 sm:px-5">
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
            <Icon size={19} />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="font-bold text-slate-900 dark:text-white">{title}</h2>
          {subtitle && (
            <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {action}
    </div>
  );
}

function MetricCard({
  title,
  value,
  note,
  icon: Icon,
  tone,
}: {
  title: string;
  value: string;
  note: string;
  icon: React.ElementType;
  tone: "blue" | "violet" | "emerald" | "amber" | "rose";
}) {
  const tones = {
    blue: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
    violet:
      "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300",
    emerald:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
    amber:
      "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
    rose: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300",
  };

  return (
    <div className="group relative min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md motion-reduce:transform-none motion-reduce:transition-none dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-3 break-words text-2xl font-black tracking-tight text-slate-950 dark:text-white sm:text-3xl">
            {value}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {note}
          </p>
        </div>
        <span
          className={cx(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl",
            tones[tone],
          )}
        >
          <Icon size={21} strokeWidth={2} />
        </span>
      </div>
      <div className="absolute -bottom-8 -end-8 h-24 w-24 rounded-full bg-slate-100/70 transition-transform duration-300 group-hover:scale-150 dark:bg-slate-800/40" />
    </div>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center px-5 py-10 text-center">
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
        <FileBarChart size={23} />
      </span>
      <p className="font-semibold text-slate-700 dark:text-slate-200">
        {title}
      </p>
      <p className="mt-1 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">
        {description}
      </p>
    </div>
  );
}

function ProgressBar({
  value,
  color = "bg-indigo-500",
}: {
  value: number;
  color?: string;
}) {
  const safeValue = Math.max(0, Math.min(100, value));

  return (
    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
      <div
        className={cx(
          "h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none",
          color,
        )}
        style={{ width: `${safeValue}%` }}
      />
    </div>
  );
}

// ======================================================
// Main dashboard
// ======================================================

export default function ClassOverviewDashboard({
  classId,
  className,
  gradeLevel,
  academicYears,
  initialAcademicYearId,
  locale,
}: Props) {
  const t = translations[locale];
  const isRTL = locale === "ar";

  const [academicYearId, setAcademicYearId] = useState(initialAcademicYearId);

  const [data, setData] = useState<OverviewData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<TabId>("overview");

  const [studentSearch, setStudentSearch] = useState("");

  const [studentFilter, setStudentFilter] = useState<
    "all" | "complete" | "incomplete" | "top"
  >("all");

  const [isDark, setIsDark] = useState(false);

  const loadData = useCallback(async () => {
    if (!academicYearId) {
      setData(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `/api/classes/${encodeURIComponent(classId)}?academicYearId=${encodeURIComponent(academicYearId)}`,
        {
          cache: "no-store",
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || t.loadError);
      }

      setData(result as OverviewData);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.loadError);
    } finally {
      setLoading(false);
    }
  }, [academicYearId, classId, t.loadError]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [loadData]);

  useEffect(() => {
    const updateTheme = () => {
      setIsDark(document.documentElement.classList.contains("dark"));
    };

    updateTheme();

    const observer = new MutationObserver(updateTheme);

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  const chartColors = useMemo(
    () => ({
      text: isDark ? "#cbd5e1" : "#475569",
      muted: isDark ? "#94a3b8" : "#64748b",
      grid: isDark ? "#293548" : "#e8edf4",
      background: "transparent",
    }),
    [isDark],
  );

  const students = data?.students.results ?? [];

  const filteredStudents = useMemo(() => {
    let result = [...students];

    const query = studentSearch.trim().toLowerCase();

    if (query) {
      result = result.filter((student) =>
        student.studentName.toLowerCase().includes(query),
      );
    }

    if (studentFilter === "complete") {
      result = result.filter((student) => student.complete);
    } else if (studentFilter === "incomplete") {
      result = result.filter((student) => !student.complete);
    } else if (studentFilter === "top") {
      result = result
        .filter((student) => student.complete && student.percentage !== null)
        .sort((a, b) => (b.percentage ?? 0) - (a.percentage ?? 0))
        .slice(0, 10);
    }

    if (studentFilter !== "top") {
      result.sort((a, b) =>
        a.studentName.localeCompare(
          b.studentName,
          locale === "ar" ? "ar" : locale === "fr" ? "fr" : "en",
        ),
      );
    }

    return result;
  }, [students, studentSearch, studentFilter, locale]);

  const subjectChartOption = useMemo(() => {
    const subjects = data?.academicPerformance.subjects ?? [];

    return {
      backgroundColor: chartColors.background,
      animationDuration: 650,
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        backgroundColor: isDark ? "#0f172a" : "#ffffff",
        borderColor: chartColors.grid,
        textStyle: { color: isDark ? "#f8fafc" : "#0f172a" },
        formatter: (items: Array<{ name: string; value: number | null }>) => {
          const item = items[0];
          return `${item.name}<br/>${t.average}: ${item.value === null ? "—" : `${item.value}%`}`;
        },
      },
      grid: {
        left: 12,
        right: 24,
        top: 18,
        bottom: 58,
        containLabel: true,
      },
      xAxis: {
        type: "category",
        data: subjects.map((item) => item.subjectName),
        axisLabel: {
          color: chartColors.muted,
          interval: 0,
          rotate: subjects.length > 5 ? 25 : 0,
          width: 90,
          overflow: "truncate",
        },
        axisLine: { lineStyle: { color: chartColors.grid } },
        axisTick: { show: false },
      },
      yAxis: {
        type: "value",
        min: 0,
        max: 100,
        axisLabel: {
          color: chartColors.muted,
          formatter: "{value}%",
        },
        splitLine: {
          lineStyle: { color: chartColors.grid, type: "dashed" },
        },
      },
      series: [
        {
          type: "bar",
          data: subjects.map((item) => item.average),
          barMaxWidth: 42,
          showBackground: true,
          backgroundStyle: {
            color: isDark ? "#1e293b" : "#f1f5f9",
            borderRadius: [7, 7, 0, 0],
          },
          itemStyle: {
            borderRadius: [7, 7, 0, 0],
            color: (params: { value: number | null }) => {
              if (params.value === null) return "#cbd5e1";
              if (params.value >= 75) return "#10b981";
              if (params.value >= 50) return "#6366f1";
              return "#f59e0b";
            },
          },
          label: {
            show: true,
            position: "top",
            color: chartColors.text,
            formatter: (params: { value: number | null }) =>
              params.value === null ? "—" : `${params.value}%`,
            fontSize: 10,
          },
        },
      ],
    };
  }, [data, chartColors, isDark, t.average]);

  const buildAttendanceChartOption = (
    summary: AttendanceRegister["summary"] | undefined,
  ) => {

    return {
      animationDuration: 650,
      tooltip: {
        trigger: "item",
        backgroundColor: isDark ? "#0f172a" : "#ffffff",
        borderColor: chartColors.grid,
        textStyle: { color: isDark ? "#f8fafc" : "#0f172a" },
        formatter: "{b}: {c} ({d}%)",
      },
      legend: {
        bottom: 0,
        left: "center",
        textStyle: { color: chartColors.text },
        itemWidth: 10,
        itemHeight: 10,
      },
      series: [
        {
          name: t.attendance,
          type: "pie",
          radius: ["48%", "72%"],
          center: ["50%", "43%"],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 7,
            borderColor: isDark ? "#0f172a" : "#ffffff",
            borderWidth: 3,
          },
          label: { show: false },
          emphasis: {
            label: {
              show: true,
              fontSize: 15,
              fontWeight: "bold",
              color: chartColors.text,
            },
          },
          data: [
            {
              value: summary?.present ?? 0,
              name: t.present,
              itemStyle: { color: "#10b981" },
            },
            {
              value: summary?.absent ?? 0,
              name: t.absent,
              itemStyle: { color: "#f43f5e" },
            },
            {
              value: summary?.late ?? 0,
              name: t.late,
              itemStyle: { color: "#f59e0b" },
            },
            {
              value: summary?.excused ?? 0,
              name: t.excused,
              itemStyle: { color: "#64748b" },
            },
          ],
        },
      ],
    };
  };

  const studentDistributionOption = useMemo(() => {
    const complete = data?.academicPerformance.completedStudents ?? 0;
    const incomplete = data?.academicPerformance.incompleteStudents ?? 0;

    return {
      tooltip: {
        trigger: "item",
        formatter: "{b}: {c} ({d}%)",
      },
      legend: {
        bottom: 0,
        textStyle: { color: chartColors.text },
      },
      series: [
        {
          type: "pie",
          radius: ["52%", "76%"],
          center: ["50%", "43%"],
          label: { show: false },
          itemStyle: {
            borderRadius: 7,
            borderColor: isDark ? "#0f172a" : "#ffffff",
            borderWidth: 3,
          },
          data: [
            {
              value: complete,
              name: t.completed,
              itemStyle: { color: "#10b981" },
            },
            {
              value: incomplete,
              name: t.incomplete,
              itemStyle: { color: "#f59e0b" },
            },
          ],
        },
      ],
    };
  }, [data, chartColors, isDark, t.completed, t.incomplete]);

  const tabs: Array<{ id: TabId; label: string; icon: React.ElementType }> = [
    { id: "overview", label: t.overview, icon: LayoutDashboard },
    { id: "academic", label: t.academic, icon: TrendingUp },
    { id: "attendance", label: t.attendance, icon: CalendarDays },
    { id: "students", label: t.students, icon: Users },
    { id: "assessments", label: t.assessments, icon: ClipboardCheck },
    { id: "promotion", label: t.promotion, icon: GraduationCap },
    { id: "operations", label: t.operations, icon: Activity },
  ];

  const year = academicYears.find((item) => item.id === academicYearId);

  const formatUpdatedAt = data?.generatedAt
    ? new Intl.DateTimeFormat(
        locale === "ar" ? "ar" : locale === "fr" ? "fr-FR" : "en-US",
        { dateStyle: "medium", timeStyle: "short" },
      ).format(new Date(data.generatedAt))
    : "";

  // ==================================================
  // Loading and error
  // ==================================================

  if (!academicYears.length) {
    return (
      <Panel>
        <EmptyState
          title={t.noAcademicYear}
          description={t.noDataDescription}
        />
      </Panel>
    );
  }

  if (loading && !data) {
    return (
      <div className="space-y-5" role="status" aria-live="polite">
        <div className="h-44 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800 motion-reduce:animate-none" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-32 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800 motion-reduce:animate-none"
            />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800 motion-reduce:animate-none" />
        <span className="sr-only">{t.loading}</span>
      </div>
    );
  }

  if (error && !data) {
    return (
      <Panel className="border-rose-200 dark:border-rose-900">
        <div className="flex flex-col items-center px-5 py-12 text-center">
          <ShieldAlert size={34} className="text-rose-500" />
          <h2 className="mt-4 font-bold text-slate-900 dark:text-white">
            {t.loadError}
          </h2>
          <p className="mt-2 max-w-lg text-sm text-rose-600 dark:text-rose-300">
            {error}
          </p>
          <button
            type="button"
            onClick={() => void loadData()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <RefreshCw size={16} />
            {t.retry}
          </button>
        </div>
      </Panel>
    );
  }

  if (!data) return null;

  // ==================================================
  // Sections
  // ==================================================

  const renderStudentsTable = () => (
    <Panel>
      <PanelHeading
        title={t.studentPerformance}
        subtitle={`${filteredStudents.length} / ${students.length} ${t.studentsCount}`}
        icon={Users}
      />

      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <Search
            size={17}
            className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={studentSearch}
            onChange={(event) => setStudentSearch(event.target.value)}
            placeholder={t.searchStudents}
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 ps-10 pe-3 text-sm outline-none transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <select
          value={studentFilter}
          onChange={(event) =>
            setStudentFilter(event.target.value as typeof studentFilter)
          }
          className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium outline-none focus:border-indigo-400 dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="all">{t.allStudents}</option>
          <option value="complete">{t.completed}</option>
          <option value="incomplete">{t.incomplete}</option>
          <option value="top">{t.topPerformers}</option>
        </select>
      </div>

      {filteredStudents.length === 0 ? (
        <EmptyState title={t.noStudents} description={t.noDataDescription} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-start text-sm">
            <thead className="bg-slate-50 text-xs font-bold text-slate-500 dark:bg-slate-800/70 dark:text-slate-300">
              <tr>
                <th className="px-5 py-3 text-start">#</th>
                <th className="px-5 py-3 text-start">{t.student}</th>
                <th className="px-5 py-3 text-start">{t.score}</th>
                <th className="px-5 py-3 text-start">{t.progress}</th>
                <th className="px-5 py-3 text-start">{t.status}</th>
                <th className="px-5 py-3 text-start">{t.viewProfile}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredStudents.map((student, index) => (
                <tr
                  key={student.enrollmentId}
                  className="transition-colors hover:bg-indigo-50/50 dark:hover:bg-indigo-500/5"
                >
                  <td className="px-5 py-4 text-slate-400">{index + 1}</td>
                  <td className="px-5 py-4 font-semibold text-slate-800 dark:text-slate-100">
                    {student.studentName}
                  </td>
                  <td className="px-5 py-4 font-semibold tabular-nums">
                    {student.possible > 0
                      ? `${numberFormat(student.earned, locale)} / ${numberFormat(student.possible, locale)}`
                      : "—"}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex min-w-28 items-center gap-2">
                      <div className="flex-1">
                        <ProgressBar
                          value={
                            student.requiredSubjects > 0
                              ? (student.completedSubjects /
                                  student.requiredSubjects) *
                                100
                              : 0
                          }
                          color={
                            student.complete ? "bg-emerald-500" : "bg-amber-500"
                          }
                        />
                      </div>
                      <span className="text-xs tabular-nums text-slate-500">
                        {student.completedSubjects}/{student.requiredSubjects}
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={cx(
                        "inline-flex rounded-full px-2.5 py-1 text-xs font-bold",
                        student.complete
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                          : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
                      )}
                    >
                      {student.complete ? t.complete : t.pending}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <Link
                      href={`/students/${student.studentId}`}
                      className="font-semibold text-indigo-600 hover:text-indigo-800 hover:underline dark:text-indigo-300"
                    >
                      {t.viewProfile}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );

  const renderSubjectTable = () => (
    <Panel>
      <PanelHeading
        title={t.subjectPerformance}
        subtitle={t.finalResultBasis}
        icon={BookOpen}
      />

      {data.academicPerformance.subjects.length === 0 ? (
        <EmptyState title={t.noSubjects} description={t.noDataDescription} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-start text-sm">
            <thead className="bg-slate-50 text-xs font-bold text-slate-500 dark:bg-slate-800/70 dark:text-slate-300">
              <tr>
                <th className="px-5 py-3 text-start">{t.subject}</th>
                <th className="px-5 py-3 text-start">{t.average}</th>
                <th className="px-5 py-3 text-start">{t.recorded}</th>
                <th className="px-5 py-3 text-start">{t.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.academicPerformance.subjects.map((subject) => (
                <tr
                  key={subject.subjectId}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <td className="px-5 py-4 font-semibold">
                    {subject.subjectName}
                  </td>
                  <td className="px-5 py-4 font-bold tabular-nums">
                    {percent(subject.average, locale)}
                  </td>
                  <td className="px-5 py-4 text-slate-500">
                    {subject.completed}
                  </td>
                  <td className="px-5 py-4">
                    {subject.missingExam ? (
                      <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                        {t.noExam}
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                        {t.recorded}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );

  const renderOverview = () => (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        <MetricCard
          title={t.totalStudents}
          value={numberFormat(data.students.total, locale)}
          note={t.enrolledStudents}
          icon={Users}
          tone="blue"
        />
        <MetricCard
          title={t.academicAverage}
          value={percent(data.academicPerformance.average, locale)}
          note={t.studentsWithResults}
          icon={TrendingUp}
          tone="violet"
        />
        <MetricCard
          title={t.attendanceRate}
          value={percent(data.dailyAttendance.rate, locale)}
          note={t.dailyAttendance}
          icon={CalendarDays}
          tone="emerald"
        />
        <MetricCard
          title={t.incompleteResults}
          value={numberFormat(
            data.academicPerformance.incompleteStudents,
            locale,
          )}
          note={t.incomplete}
          icon={ShieldAlert}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-5">
        <Panel className="xl:col-span-3">
          <PanelHeading
            title={t.subjectPerformance}
            subtitle={t.finalResultBasis}
            icon={TrendingUp}
          />
          {data.academicPerformance.subjects.length ? (
            <div className="p-3 sm:p-5">
              <ReactECharts
                option={subjectChartOption}
                notMerge
                lazyUpdate
                style={{ height: 330, width: "100%" }}
              />
            </div>
          ) : (
            <EmptyState
              title={t.noSubjects}
              description={t.noDataDescription}
            />
          )}
        </Panel>

        <Panel className="xl:col-span-2">
          <PanelHeading
            title={t.studentsWithResults}
            subtitle={t.academicSnapshot}
            icon={FileBarChart}
          />
          {data.students.total > 0 ? (
            <div className="p-3 sm:p-4">
              <ReactECharts
                option={studentDistributionOption}
                notMerge
                lazyUpdate
                style={{ height: 300, width: "100%" }}
              />
              <div className="mt-2 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-500/10">
                  <p className="text-xs text-emerald-700 dark:text-emerald-300">
                    {t.completed}
                  </p>
                  <p className="mt-1 text-xl font-black text-emerald-800 dark:text-emerald-200">
                    {data.academicPerformance.completedStudents}
                  </p>
                </div>
                <div className="rounded-xl bg-amber-50 p-3 dark:bg-amber-500/10">
                  <p className="text-xs text-amber-700 dark:text-amber-300">
                    {t.incomplete}
                  </p>
                  <p className="mt-1 text-xl font-black text-amber-800 dark:text-amber-200">
                    {data.academicPerformance.incompleteStudents}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <EmptyState title={t.noData} description={t.noDataDescription} />
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {renderSubjectTable()}

        <Panel>
          <PanelHeading
            title={t.attendanceSummary}
            subtitle={t.dailyAttendance}
            icon={CalendarDays}
          />
          {data.dailyAttendance.available ? (
            <div className="p-3 sm:p-4">
              <ReactECharts
                option={buildAttendanceChartOption(data.dailyAttendance.summary)}
                notMerge
                lazyUpdate
                style={{ height: 280, width: "100%" }}
              />
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  {
                    label: t.present,
                    value: data.dailyAttendance.summary.present,
                    color: "text-emerald-600",
                  },
                  {
                    label: t.absent,
                    value: data.dailyAttendance.summary.absent,
                    color: "text-rose-600",
                  },
                  {
                    label: t.late,
                    value: data.dailyAttendance.summary.late,
                    color: "text-amber-600",
                  },
                  {
                    label: t.excused,
                    value: data.dailyAttendance.summary.excused,
                    color: "text-slate-500",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70"
                  >
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.label}
                    </p>
                    <p className={cx("mt-1 text-lg font-black", item.color)}>
                      {numberFormat(item.value, locale)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyState
              title={t.noAttendance}
              description={t.noDataDescription}
            />
          )}
        </Panel>
      </div>

      {renderStudentsTable()}
    </div>
  );

  const renderAcademic = () => (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          title={t.academicAverage}
          value={percent(data.academicPerformance.average, locale)}
          note={t.finalResultBasis}
          icon={TrendingUp}
          tone="violet"
        />
        <MetricCard
          title={t.completed}
          value={numberFormat(
            data.academicPerformance.completedStudents,
            locale,
          )}
          note={t.studentsWithResults}
          icon={CheckCircle2}
          tone="emerald"
        />
        <MetricCard
          title={t.incomplete}
          value={numberFormat(
            data.academicPerformance.incompleteStudents,
            locale,
          )}
          note={t.incompleteResults}
          icon={ShieldAlert}
          tone="amber"
        />
      </div>

      <Panel>
        <PanelHeading
          title={t.subjectPerformance}
          subtitle={t.finalResultBasis}
          icon={TrendingUp}
        />
        {data.academicPerformance.subjects.length ? (
          <div className="p-3 sm:p-5">
            <ReactECharts
              option={subjectChartOption}
              notMerge
              lazyUpdate
              style={{ height: 380, width: "100%" }}
            />
          </div>
        ) : (
          <EmptyState title={t.noSubjects} description={t.noDataDescription} />
        )}
      </Panel>

      {renderSubjectTable()}
      {renderStudentsTable()}
    </div>
  );

  const renderAttendanceRegister = (
    register: AttendanceRegister,
    title: string,
    height: number,
  ) => (
    <section className="space-y-4" aria-label={title}>
      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
        {title}
      </h3>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title={t.attendanceRate}
          value={percent(register.rate, locale)}
          note={title}
          icon={CalendarDays}
          tone="emerald"
        />
        <MetricCard
          title={t.present}
          value={numberFormat(register.summary.present, locale)}
          note={t.totalRecords}
          icon={CheckCircle2}
          tone="emerald"
        />
        <MetricCard
          title={t.absent}
          value={numberFormat(register.summary.absent, locale)}
          note={t.totalRecords}
          icon={UserX}
          tone="rose"
        />
        <MetricCard
          title={t.late}
          value={numberFormat(register.summary.late, locale)}
          note={t.totalRecords}
          icon={Clock3}
          tone="amber"
        />
      </div>

      <Panel>
        <PanelHeading
          title={t.attendanceSummary}
          subtitle={`${t.source}: ${title}`}
          icon={CalendarDays}
        />
        {register.available ? (
          <div className="grid grid-cols-1 items-center gap-4 p-4 md:grid-cols-2 md:p-6">
            <ReactECharts
              option={buildAttendanceChartOption(register.summary)}
              notMerge
              lazyUpdate
              style={{ height, width: "100%" }}
            />
            <div className="space-y-5">
              {[
                {
                  label: t.present,
                  value: register.summary.present,
                  color: "bg-emerald-500",
                },
                {
                  label: t.absent,
                  value: register.summary.absent,
                  color: "bg-rose-500",
                },
                {
                  label: t.late,
                  value: register.summary.late,
                  color: "bg-amber-500",
                },
                {
                  label: t.excused,
                  value: register.summary.excused,
                  color: "bg-slate-500",
                },
              ].map((item) => {
                const total = register.summary.total;
                const ratio = total > 0 ? (item.value / total) * 100 : 0;

                return (
                  <div key={item.label}>
                    <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {item.label}
                      </span>
                      <span className="font-bold tabular-nums">
                        {numberFormat(item.value, locale)} ·{" "}
                        {percent(ratio, locale)}
                      </span>
                    </div>
                    <ProgressBar value={ratio} color={item.color} />
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <EmptyState
            title={t.noAttendance}
            description={t.noDataDescription}
          />
        )}
      </Panel>
    </section>
  );

  // Three separate registers. They are never added together.
  const renderAttendance = () => (
    <div className="space-y-8">
      {renderAttendanceRegister(data.dailyAttendance, t.dailyAttendance, 320)}
      {renderAttendanceRegister(
        data.attendance,
        t.classAttendanceSubject,
        280,
      )}
      {renderAttendanceRegister(
        data.sessionAttendance,
        t.classAttendanceSessions,
        280,
      )}

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
        <div className="flex items-start gap-3">
          <ShieldAlert size={19} className="mt-0.5 shrink-0" />
          <p>{t.attendanceNote}</p>
        </div>
      </div>
    </div>
  );

  const renderAssessments = () => (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title={t.finalExams}
          value={numberFormat(data.assessments.finalExams, locale)}
          note={t.assessmentsOverview}
          icon={GraduationCap}
          tone="violet"
        />
        <MetricCard
          title={t.tests}
          value={numberFormat(data.assessments.tests, locale)}
          note={t.assessmentsOverview}
          icon={ClipboardList}
          tone="blue"
        />
        <MetricCard
          title={t.finalGrades}
          value={numberFormat(data.assessments.finalGrades, locale)}
          note={t.recorded}
          icon={Award}
          tone="emerald"
        />
        <MetricCard
          title={t.testGrades}
          value={numberFormat(data.assessments.testGrades, locale)}
          note={t.recorded}
          icon={ClipboardCheck}
          tone="amber"
        />
      </div>

      <Panel>
        <PanelHeading
          title={t.assessmentsOverview}
          subtitle={t.academicYear}
          icon={ClipboardCheck}
        />
        <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: t.finalExams,
              value: data.assessments.finalExams,
              color: "text-violet-600",
            },
            {
              label: t.tests,
              value: data.assessments.tests,
              color: "text-blue-600",
            },
            {
              label: t.finalGrades,
              value: data.assessments.finalGrades,
              color: "text-emerald-600",
            },
            {
              label: t.testGrades,
              value: data.assessments.testGrades,
              color: "text-amber-600",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70"
            >
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {item.label}
              </p>
              <p className={cx("mt-2 text-3xl font-black", item.color)}>
                {numberFormat(item.value, locale)}
              </p>
            </div>
          ))}
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <LinkCard
          icon={GraduationCap}
          title={t.examsManagement}
          description={t.finalExams}
          href="/exams"
          action={t.openExams}
          tone="violet"
        />
        <LinkCard
          icon={ClipboardList}
          title={t.testsManagement}
          description={t.tests}
          href="/tests"
          action={t.openTests}
          tone="blue"
        />
      </div>
    </div>
  );

  const renderPromotion = () => (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title={t.promotionRate}
          value={percent(data.promotion.successRate, locale)}
          note={t.promotionSummary}
          icon={TrendingUp}
          tone="emerald"
        />
        <MetricCard
          title={t.promoted}
          value={numberFormat(data.promotion.promoted, locale)}
          note={t.promotionSummary}
          icon={CheckCircle2}
          tone="emerald"
        />
        <MetricCard
          title={t.retained}
          value={numberFormat(data.promotion.retained, locale)}
          note={t.promotionSummary}
          icon={UserX}
          tone="rose"
        />
        <MetricCard
          title={t.pendingDecisions}
          value={numberFormat(data.promotion.pending, locale)}
          note={t.promotionSummary}
          icon={Clock3}
          tone="amber"
        />
      </div>

      <Panel>
        <PanelHeading
          title={t.promotionSummary}
          subtitle={t.academicYear}
          icon={GraduationCap}
        />
        {data.promotion.decided > 0 ? (
          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: t.promoted,
                value: data.promotion.promoted,
                color: "bg-emerald-500",
                text: "text-emerald-700 dark:text-emerald-300",
              },
              {
                label: t.retained,
                value: data.promotion.retained,
                color: "bg-rose-500",
                text: "text-rose-700 dark:text-rose-300",
              },
              {
                label: t.graduated,
                value: data.promotion.graduated,
                color: "bg-violet-500",
                text: "text-violet-700 dark:text-violet-300",
              },
              {
                label: t.pendingDecisions,
                value: data.promotion.pending,
                color: "bg-amber-500",
                text: "text-amber-700 dark:text-amber-300",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70"
              >
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                  {item.label}
                </p>
                <p className={cx("mt-2 text-3xl font-black", item.text)}>
                  {numberFormat(item.value, locale)}
                </p>
                <div className="mt-4">
                  <ProgressBar
                    value={
                      data.students.total > 0
                        ? (item.value / data.students.total) * 100
                        : 0
                    }
                    color={item.color}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title={t.noDecisions} description={t.noDataDescription} />
        )}
      </Panel>

      <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm leading-6 text-indigo-900 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-indigo-200">
        <div className="flex items-start gap-3">
          <ShieldAlert size={19} className="mt-0.5 shrink-0" />
          <p>{t.passReference}</p>
        </div>
      </div>
    </div>
  );

  const renderOperations = () => (
    <div className="space-y-5">
      <Panel>
        <PanelHeading
          title={t.operations}
          subtitle={t.classTimetable}
          icon={LayoutDashboard}
        />
        <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
          <LinkCard
            icon={CalendarDays}
            title={t.classTimetable}
            description={t.timetableDescription}
            href="/timetable"
            action={t.openTimetable}
            tone="blue"
          />
          <LinkCard
            icon={ClipboardCheck}
            title={t.attendanceRegister}
            description={t.attendance}
            href="/attendance"
            action={t.openAttendance}
            tone="emerald"
          />
          <LinkCard
            icon={GraduationCap}
            title={t.examsManagement}
            description={t.assessments}
            href="/exams"
            action={t.openExams}
            tone="violet"
          />
          <LinkCard
            icon={ClipboardList}
            title={t.testsManagement}
            description={t.assessments}
            href="/tests"
            action={t.openTests}
            tone="amber"
          />
          <LinkCard
            icon={FileText}
            title={t.resultsReports}
            description={t.academic}
            href="/results"
            action={t.openResults}
            tone="blue"
          />
          <LinkCard
            icon={FileBarChart}
            title={t.resultsReports}
            description={t.exportNote}
            href="/reports"
            action={t.openReports}
            tone="emerald"
          />
        </div>
      </Panel>

      <Panel>
        <PanelHeading
          title={t.academicSnapshot}
          subtitle={t.academicYear}
          icon={BookOpen}
        />
        <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
          <InfoTile
            label={t.academicSubjects}
            value={data.academicPerformance.subjects.length}
          />
          <InfoTile label={t.enrolledStudents} value={data.students.total} />
          <InfoTile
            label={`${t.dailyAttendance} · ${t.totalRecords}`}
            value={data.dailyAttendance.summary.total}
          />
        </div>
      </Panel>
    </div>
  );

  // ==================================================
  // Main layout
  // ==================================================

  return (
    <div className="min-w-0 space-y-5">
      <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-indigo-800 to-violet-700 p-5 text-white shadow-lg shadow-indigo-950/10 sm:p-7 lg:p-8">
        <div className="pointer-events-none absolute -end-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-28 start-1/3 h-72 w-72 rounded-full bg-fuchsia-400/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="min-w-0">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-indigo-100">
              <GraduationCap size={14} />
              {t.classIdentity}
            </div>

            <h1 className="break-words text-3xl font-black tracking-tight sm:text-4xl lg:text-5xl">
              {className}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-indigo-100">
              <span>
                {t.gradeLabel} {gradeLevel}
              </span>
              <span className="h-1 w-1 rounded-full bg-indigo-300" />
              <span>
                {numberFormat(data.students.total, locale)} {t.studentsCount}
              </span>
              {year && (
                <>
                  <span className="h-1 w-1 rounded-full bg-indigo-300" />
                  <span>{year.name}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="class-academic-year">
              {t.academicYear}
            </label>
            <div className="relative min-w-0 flex-1 sm:flex-none">
              <select
                id="class-academic-year"
                value={academicYearId}
                onChange={(event) => setAcademicYearId(event.target.value)}
                className="h-11 w-full min-w-40 appearance-none rounded-xl border border-white/20 bg-white/10 px-4 pe-10 text-sm font-semibold text-white outline-none backdrop-blur transition hover:bg-white/15 focus:ring-2 focus:ring-white/50"
              >
                {academicYears.map((item) => (
                  <option
                    key={item.id}
                    value={item.id}
                    className="bg-white text-slate-900"
                  >
                    {item.name}
                    {item.isActive ? " •" : ""}
                  </option>
                ))}
              </select>
              <ChevronDown
                size={16}
                className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-white"
              />
            </div>

            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loading}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 text-sm font-semibold text-white transition hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
              <span className="hidden sm:inline">{t.refresh}</span>
            </button>
          </div>
        </div>

        <div className="relative mt-7 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-4 text-xs text-indigo-100">
          <span>
            {t.academicYear}: {year?.name ?? "—"}
          </span>
          <span>
            {t.lastUpdated}: {formatUpdatedAt}
          </span>
        </div>
      </header>

      {error && data && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadData()}
            className="font-bold underline"
          >
            {t.retry}
          </button>
        </div>
      )}

      <nav
        aria-label="Class dashboard sections"
        className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap gap-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "inline-flex min-h-10 items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition duration-200 sm:px-4 sm:text-sm",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900",
                  active
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                    : "text-slate-600 hover:bg-slate-100 hover:text-indigo-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-indigo-300",
                )}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {loading && data && (
        <div className="h-1 overflow-hidden rounded-full bg-indigo-100 dark:bg-indigo-950">
          <div className="h-full w-1/3 animate-pulse rounded-full bg-indigo-600 motion-reduce:animate-none" />
        </div>
      )}

      {activeTab === "overview" && renderOverview()}
      {activeTab === "academic" && renderAcademic()}
      {activeTab === "attendance" && renderAttendance()}
      {activeTab === "students" && renderStudentsTable()}
      {activeTab === "assessments" && renderAssessments()}
      {activeTab === "promotion" && renderPromotion()}
      {activeTab === "operations" && renderOperations()}

      <footer className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2 text-xs text-slate-400">
        <span>
          {className} · {year?.name ?? ""}
        </span>
        <span>{t.exportNote}</span>
      </footer>
    </div>
  );
}

// ======================================================
// Small reusable components
// ======================================================

function LinkCard({
  icon: Icon,
  title,
  description,
  href,
  action,
  tone,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  href: string;
  action: string;
  tone: "blue" | "violet" | "emerald" | "amber";
}) {
  const tones = {
    blue: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
    violet:
      "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300",
    emerald:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
    amber:
      "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
  };

  return (
    <Link
      href={href}
      className="group flex min-w-0 items-start gap-3 rounded-2xl border border-slate-200 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:bg-indigo-50/40 hover:shadow-sm motion-reduce:transform-none motion-reduce:transition-none dark:border-slate-800 dark:hover:border-indigo-900 dark:hover:bg-indigo-500/5"
    >
      <span
        className={cx(
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
          tones[tone],
        )}
      >
        <Icon size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-slate-800 dark:text-slate-100">
          {title}
        </span>
        <span className="mt-1 block text-xs leading-5 text-slate-500 dark:text-slate-400">
          {description}
        </span>
        <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-300">
          {action}
          <ArrowUpRight size={14} />
        </span>
      </span>
    </Link>
  );
}

function InfoTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/70">
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
        {value.toLocaleString()}
      </p>
    </div>
  );
}
