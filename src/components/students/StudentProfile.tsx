
"use client";

import { useState } from "react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";

export type StudentProfileType = {
    student: {
        id: string;
        admissionNumber: string;
        firstName: string;
        middleName: string;
        lastName: string;
        dateOfBirth: string;
        gender: string;
        nationality: string;
        nationalId: string | null;
        photo: string | null;
        phone: string;
        email: string | null;
        address: string;
        city: string;
        status: string;
        notes: string | null;
    };

    currentEnrollment: {
        class: {
            name: string;
            gradeLevel: number;
        };
        academicYear: {
            name: string;
        };
    } | null;

    attendance: {
        rate: number;
        total: number;
        present: number;
        absent: number;
        late: number;
        recent: {
            id: string;
            date: string;
            status: string;
            note: string | null;
        }[];
    };

    // School-day register, kept separate from class attendance above.
    dailyAttendance: {
        rate: number;
        total: number;
        present: number;
        absent: number;
        late: number;
        recent: {
            id: string;
            date: string;
            status: string;
            note: string | null;
        }[];
    };

    academic: {
        average: number;
        subjects: {
            id: string;
            name: string;
            average: number;
        }[];
        recentGrades: {
            id: string;
            title: string;
            subjectName: string;
            score: number;
            maxScore: number;
            date: string;
        }[];
    };

    parents: {
        id: string;
        name: string;
        phone: string;
    }[];

    enrollments: {
        id: string;
        class: {
            name: string;
            gradeLevel: number;
        };
        academicYear: {
            name: string;
        };
    }[];

    promotion: {
        id: string;
        fromClass: {
            name: string;
        };
        toClass: {
            name: string;
        } | null;
        finalDecision: string;
        createdAt: string;
    }[];

    financial?: {
        currencyCode: string;
        currencyScale: number;
        invoices: { id: string; invoiceNumber: string; issueDate: string; total: number; paid: number; balance: number; status: string }[];
        payments: { id: string; receiptNumber: string; paidAt: string; amount: number; paymentMethod: string; status: string }[];
        totalInvoiced: number;
        totalPaid: number;
        balance: number;
    } | null;
    timeline: {
        id: string;
        date: string;
        title: string;
        description: string;
    }[];
};

type Props = {
    profile: StudentProfileType;
};

type Tab =
    | "overview"
    | "academic"
    | "attendance"
    | "parents"
    | "history"
    | "financial";

const profileTranslations: Record<string, Record<string, string>> = {
    en: {
        overview: "Overview", academic: "Academic", attendance: "Attendance", parents: "Parents", history: "History",
        "Financial report": "Financial report", "Admission No:": "Admission No:", "Academic Average": "Academic Average",
        "Student sections": "Student sections",
        Subjects: "Subjects", Parents: "Parents", "Total fees": "Total fees", Paid: "Paid", Remaining: "Remaining",
        "Personal Information": "Personal Information", "First Name": "First Name", "Middle Name": "Middle Name",
        "Last Name": "Last Name", "Date of Birth": "Date of Birth", Gender: "Gender", Nationality: "Nationality",
        "Contact Information": "Contact Information", Phone: "Phone", Email: "Email", "Not provided": "Not provided",
        Address: "Address", City: "City", "National ID": "National ID", "School Information": "School Information",
        "Academic Year": "Academic Year", Class: "Class", "Grade Level": "Grade Level",
        "Student is not currently enrolled.": "Student is not currently enrolled.", Notes: "Notes",
        "No notes available.": "No notes available.", "Subject Performance": "Subject Performance",
        "No academic records yet.": "No academic records yet.", "Recent Tests & Exams": "Recent Tests & Exams",
        "No grades available.": "No grades available.", Assessment: "Assessment", Subject: "Subject", Score: "Score",
        Date: "Date", Total: "Total", Present: "Present", Absent: "Absent", Late: "Late",
        "Recent Attendance": "Recent Attendance", "No attendance records yet.": "No attendance records yet.",
        "Daily attendance": "Daily attendance", "Class attendance": "Class attendance", "Daily attendance (school day)": "Daily attendance (school day)", "Class attendance (by subject)": "Class attendance (by subject)", "Recent daily attendance": "Recent daily attendance", "No daily attendance records yet.": "No daily attendance records yet.",
        "Attendance recorded": "Attendance recorded", "Parents & Guardians": "Parents & Guardians",
        "No parents or guardians linked.": "No parents or guardians linked.", "Academic History": "Academic History",
        "No enrollment history.": "No enrollment history.", Grade: "Grade", "Promotion History": "Promotion History",
        "No promotion decisions yet.": "No promotion decisions yet.", "Not promoted": "Not promoted",
        "Student Timeline": "Student Timeline", "No timeline events yet.": "No timeline events yet.",
        Enrollment: "Enrollment", "Attendance marked as": "Attendance marked as", "Unknown subject": "Unknown subject",
        "Academic year": "Academic year",
        Active: "Active", Inactive: "Inactive", Archived: "Archived", active: "Active", inactive: "Inactive", archived: "Archived",
        Graduate: "Graduate", Enrolled: "Enrolled", "No current enrollment": "No current enrollment",
        male: "Male", female: "Female", other: "Other",
        present: "Present", absent: "Absent", late: "Late", promote: "Promoted", promoted: "Promoted", retain: "Retained",
        retained: "Retained", graduate: "Graduated", "No promotion": "No promotion", "Repeat year": "Repeat year", draft: "Draft", issued: "Issued", void: "Void",
        "bank transfer": "Bank transfer", "mobile money": "Mobile money", cash: "Cash", card: "Card", cheque: "Cheque",
    },
    ar: {
        overview: "نظرة عامة", academic: "الأكاديمية", attendance: "الحضور", parents: "أولياء الأمور", history: "السجل",
        "Financial report": "التقرير المالي", "Admission No:": "رقم القيد:", "Academic Average": "المعدل الأكاديمي",
        "Student sections": "أقسام الطالب",
        Subjects: "المواد", Parents: "أولياء الأمور", "Total fees": "إجمالي الرسوم", Paid: "المدفوع", Remaining: "المتبقي",
        "Personal Information": "المعلومات الشخصية", "First Name": "الاسم الأول", "Middle Name": "الاسم الأوسط",
        "Last Name": "اسم العائلة", "Date of Birth": "تاريخ الميلاد", Gender: "النوع", Nationality: "الجنسية",
        "Contact Information": "معلومات الاتصال", Phone: "الهاتف", Email: "البريد الإلكتروني", "Not provided": "غير متوفر",
        Address: "العنوان", City: "المدينة", "National ID": "الرقم الوطني", "School Information": "معلومات المدرسة",
        "Academic Year": "السنة الدراسية", Class: "الفصل", "Grade Level": "الصف الدراسي",
        "Student is not currently enrolled.": "الطالب غير مسجل حاليًا.", Notes: "ملاحظات",
        "No notes available.": "لا توجد ملاحظات.", "Subject Performance": "أداء المواد",
        "No academic records yet.": "لا توجد سجلات أكاديمية بعد.", "Recent Tests & Exams": "الاختبارات والامتحانات الأخيرة",
        "No grades available.": "لا توجد درجات متاحة.", Assessment: "التقييم", Subject: "المادة", Score: "الدرجة",
        Date: "التاريخ", Total: "الإجمالي", Present: "حاضر", Absent: "غائب", Late: "متأخر",
        "Recent Attendance": "الحضور الأخير", "No attendance records yet.": "لا توجد سجلات حضور بعد.",
        "Daily attendance": "الحضور اليومي", "Class attendance": "حضور الحصص", "Daily attendance (school day)": "الحضور اليومي (اليوم الدراسي)", "Class attendance (by subject)": "حضور الحصص (حسب المادة)", "Recent daily attendance": "آخر سجلات الحضور اليومي", "No daily attendance records yet.": "لا توجد سجلات حضور يومي بعد.",
        "Attendance recorded": "تم تسجيل الحضور", "Parents & Guardians": "أولياء الأمور والأوصياء",
        "No parents or guardians linked.": "لا يوجد أولياء أمور أو أوصياء مرتبطون.", "Academic History": "السجل الأكاديمي",
        "No enrollment history.": "لا يوجد سجل تسجيل.", Grade: "الصف", "Promotion History": "سجل الترفيع",
        "No promotion decisions yet.": "لا توجد قرارات ترفيع بعد.", "Not promoted": "لم يتم الترفيع",
        "Student Timeline": "الجدول الزمني للطالب", "No timeline events yet.": "لا توجد أحداث في الجدول الزمني بعد.",
        Enrollment: "التسجيل", "Attendance marked as": "تم تسجيل الحضور على أنه", "Unknown subject": "مادة غير معروفة",
        "Academic year": "السنة الدراسية",
        Active: "نشط", Inactive: "غير نشط", Archived: "مؤرشف", active: "نشط", inactive: "غير نشط", archived: "مؤرشف",
        Graduate: "متخرج", Enrolled: "مسجل", "No current enrollment": "لا يوجد تسجيل حالي",
        male: "ذكر", female: "أنثى", other: "آخر",
        present: "حاضر", absent: "غائب", late: "متأخر", promote: "تم ترفيعه", promoted: "تم ترفيعه", retain: "أُبقي في الصف",
        retained: "أُبقي في الصف", graduate: "متخرج", "No promotion": "لم يتم الترفيع", "Repeat year": "إعادة السنة الدراسية", draft: "مسودة", issued: "صادر", void: "ملغى",
        "bank transfer": "تحويل مصرفي", "mobile money": "نقود عبر الهاتف", cash: "نقدًا", card: "بطاقة", cheque: "شيك",
    },
    fr: {
        overview: "Vue d'ensemble", academic: "Scolarité", attendance: "Présence", parents: "Parents", history: "Historique",
        "Financial report": "Rapport financier", "Admission No:": "N° d’admission :", "Academic Average": "Moyenne scolaire",
        "Student sections": "Sections de l’élève",
        Subjects: "Matières", Parents: "Parents", "Total fees": "Total des frais", Paid: "Payé", Remaining: "Solde",
        "Personal Information": "Informations personnelles", "First Name": "Prénom", "Middle Name": "Deuxième prénom",
        "Last Name": "Nom", "Date of Birth": "Date de naissance", Gender: "Sexe", Nationality: "Nationalité",
        "Contact Information": "Coordonnées", Phone: "Téléphone", Email: "E-mail", "Not provided": "Non renseigné",
        Address: "Adresse", City: "Ville", "National ID": "Identifiant national", "School Information": "Informations scolaires",
        "Academic Year": "Année scolaire", Class: "Classe", "Grade Level": "Niveau",
        "Student is not currently enrolled.": "L’élève n’est pas actuellement inscrit.", Notes: "Notes",
        "No notes available.": "Aucune note disponible.", "Subject Performance": "Résultats par matière",
        "No academic records yet.": "Aucun dossier scolaire pour le moment.", "Recent Tests & Exams": "Tests et examens récents",
        "No grades available.": "Aucune note disponible.", Assessment: "Évaluation", Subject: "Matière", Score: "Note",
        Date: "Date", Total: "Total", Present: "Présent", Absent: "Absent", Late: "En retard",
        "Recent Attendance": "Présences récentes", "No attendance records yet.": "Aucun relevé de présence pour le moment.",
        "Daily attendance": "Présence quotidienne", "Class attendance": "Présence en cours", "Daily attendance (school day)": "Présence quotidienne (journée scolaire)", "Class attendance (by subject)": "Présence en cours (par matière)", "Recent daily attendance": "Présences quotidiennes récentes", "No daily attendance records yet.": "Aucune présence quotidienne pour le moment.",
        "Attendance recorded": "Présence enregistrée", "Parents & Guardians": "Parents et tuteurs",
        "No parents or guardians linked.": "Aucun parent ou tuteur associé.", "Academic History": "Historique scolaire",
        "No enrollment history.": "Aucun historique d’inscription.", Grade: "Niveau", "Promotion History": "Historique des passages",
        "No promotion decisions yet.": "Aucune décision de passage pour le moment.", "Not promoted": "Non promu",
        "Student Timeline": "Chronologie de l’élève", "No timeline events yet.": "Aucun événement pour le moment.",
        Enrollment: "Inscription", "Attendance marked as": "Présence indiquée comme", "Unknown subject": "Matière inconnue",
        "Academic year": "Année scolaire",
        Active: "Actif", Inactive: "Inactif", Archived: "Archivé", active: "Actif", inactive: "Inactif", archived: "Archivé",
        Graduate: "Diplômé", Enrolled: "Inscrit", "No current enrollment": "Aucune inscription actuelle",
        male: "Masculin", female: "Féminin", other: "Autre",
        present: "Présent", absent: "Absent", late: "En retard", promote: "Promu", promoted: "Promu", retain: "Redoublement",
        retained: "Redoublement", graduate: "Diplômé", "No promotion": "Non promu", "Repeat year": "Redoubler", draft: "Brouillon", issued: "Délivré", void: "Annulé",
        "bank transfer": "Virement bancaire", "mobile money": "Paiement mobile", cash: "Espèces", card: "Carte", cheque: "Chèque",
    },
};

function translateProfile(locale: string, key: string) {
    return profileTranslations[locale]?.[key] ?? profileTranslations.en[key] ?? key;
}

function useProfileText() {
    const { locale } = useLanguage();
    return (key: string) => translateProfile(locale, key);
}

export default function StudentProfile({ profile }: Props) {
    const { direction } = useLanguage();
    const t = useProfileText();
    const [activeTab, setActiveTab] = useState<Tab>("overview");

    const student = profile.student;

    const fullName = [
        student.firstName,
        student.middleName,
        student.lastName,
    ]
        .filter(Boolean)
        .join(" ");

    const tabs: { id: Tab; label: string }[] = [
        { id: "overview", label: t("overview") },
        { id: "academic", label: t("academic") },
        { id: "attendance", label: t("attendance") },
        { id: "parents", label: t("parents") },
        { id: "history", label: t("history") },
        ...(profile.financial ? [{ id: "financial" as const, label: t("Financial report") }] : []),
    ];

    return (
        <div dir={direction} className="min-w-0 space-y-6">
            {/* ========================= */}
            {/* Header */}
            {/* ========================= */}

            <motion.section
                initial={{
                    opacity: 0,
                    y: 20,
                }}
                animate={{
                    opacity: 1,
                    y: 0,
                }}
                transition={{
                    duration: 0.45,
                }}
                className="overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl"
            >
                <div className="p-6 sm:p-8">
                    <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-center gap-5">
                            <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 text-2xl font-bold">
                                {student.photo ? (
                                    <Image
                                        src={student.photo}
                                        alt={fullName}
                                        width={96}
                                        height={96}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    student.firstName
                                        .charAt(0)
                                        .toUpperCase()
                                )}
                            </div>

                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-3">
          <h1 className="wrap-break-words text-2xl font-bold sm:text-3xl">
                                        {fullName}
                                    </h1>

                                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${student.status.toLowerCase() === "active" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200" : student.status.toLowerCase() === "archived" ? "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200" : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"}`}>
                                        {t(student.status)}
                                    </span>
                                </div>

                                <p className="mt-2 break-words text-sm text-slate-500 dark:text-slate-400">
                                    {t("Admission No:")}
                                    <span className="ms-2 break-all text-slate-700 dark:text-slate-200">
                                        {student.admissionNumber}
                                    </span>
                                </p>

                                {profile.currentEnrollment && (
                                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                        {
                                            profile.currentEnrollment.class
                                                .name
                                        }

                                        <span className="mx-2">•</span>

                                        {
                                            profile.currentEnrollment
                                                .academicYear.name
                                        }
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </motion.section>

            {/* ========================= */}
            {/* Stats */}
            {/* ========================= */}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    label="Daily attendance"
                    value={`${profile.dailyAttendance.rate}%`}
                    tone="blue"
                />

                <StatCard
                    label="Class attendance"
                    value={`${profile.attendance.rate}%`}
                    tone="blue"
                />

                <StatCard
                    label="Academic Average"
                    value={`${profile.academic.average}%`}
                    tone="violet"
                />

                <StatCard
                    label="Subjects"
                    value={profile.academic.subjects.length}
                    tone="amber"
                />

                <StatCard
                    label="Parents"
                    value={profile.parents.length}
                    tone="emerald"
                />
            </div>

            {/* ========================= */}
            {/* Tabs */}
            {/* ========================= */}

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-2">
                <div role="group" aria-label={t("Student sections")} className="flex gap-1 overflow-x-auto">
                    {tabs.map((tab) => {
                        const active = activeTab === tab.id;

                        return (
                            <button
                                key={tab.id}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setActiveTab(tab.id)}
                                className={`relative min-h-11 whitespace-nowrap rounded-xl px-4 py-3 text-sm transition hover:text-slate-900 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${active ? "font-semibold text-blue-800 dark:text-blue-200" : "text-slate-600 dark:text-slate-300"}`}
                            >
                                {active && (
                                    <motion.div
                                        layoutId="student-profile-tab"
                                        className="absolute inset-0 rounded-xl bg-blue-100/70 dark:bg-blue-900/40"
                                        transition={{
                                            type: "spring",
                                            stiffness: 400,
                                            damping: 30,
                                        }}
                                    />
                                )}

                                <span className="relative z-10">
                                    {tab.label}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* ========================= */}
            {/* Content */}
            {/* ========================= */}

            <AnimatePresence mode="wait">
                <motion.div
                    key={activeTab}
                    initial={{
                        opacity: 0,
                        x: 12,
                    }}
                    animate={{
                        opacity: 1,
                        x: 0,
                    }}
                    exit={{
                        opacity: 0,
                        x: -12,
                    }}
                    transition={{
                        duration: 0.2,
                    }}
                >
                    {activeTab === "overview" && (
                        <Overview profile={profile} />
                    )}

                    {activeTab === "academic" && (
                        <Academic profile={profile} />
                    )}

                    {activeTab === "attendance" && (
                        <Attendance profile={profile} />
                    )}

                    {activeTab === "parents" && (
                        <Parents profile={profile} />
                    )}

                    {activeTab === "history" && (
                        <History profile={profile} />
                    )}

                    {activeTab === "financial" && profile.financial && (
                        <StudentFinancialReport report={profile.financial} />
                    )}
                </motion.div>
            </AnimatePresence>
        </div>
    );
}

function StudentFinancialReport({ report }: { report: NonNullable<StudentProfileType["financial"]> }) {
    const { locale } = useLanguage()
    const labels = locale === "ar" ? {
        total: "إجمالي الرسوم", paid: "المدفوع", balance: "المتبقي", invoices: "الفواتير والأرصدة",
        invoice: "الفاتورة", date: "التاريخ", amount: "الإجمالي", receipt: "الإيصال", method: "طريقة الدفع",
        history: "سجل المدفوعات", print: "طباعة الكشف", noInvoices: "لا توجد فواتير لهذا الطالب.", noPayments: "لا توجد مدفوعات مسجلة.",
    } : locale === "fr" ? {
        total: "Total des frais", paid: "Payé", balance: "Solde", invoices: "Factures et soldes",
        invoice: "Facture", date: "Date", amount: "Total", receipt: "Reçu", method: "Mode de paiement",
        history: "Historique des paiements", print: "Imprimer le relevé", noInvoices: "Aucune facture pour cet élève.", noPayments: "Aucun paiement enregistré.",
    } : {
        total: "Total fees", paid: "Paid", balance: "Remaining", invoices: "Invoices and balances",
        invoice: "Invoice", date: "Date", amount: "Total", receipt: "Receipt", method: "Payment method",
        history: "Payment history", print: "Print statement", noInvoices: "No student invoices found.", noPayments: "No payments recorded.",
    }
    const format = (amount: number) => new Intl.NumberFormat(locale === "ar" ? "ar" : locale === "fr" ? "fr-FR" : "en", { minimumFractionDigits: report.currencyScale, maximumFractionDigits: report.currencyScale }).format(amount / (10 ** report.currencyScale)) + ` ${report.currencyCode}`;
    return (
        <section className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
                {[
                    { label: labels.total, value: report.totalInvoiced, classes: "border-blue-200 bg-blue-50/70 dark:border-blue-900/60 dark:bg-blue-950/30" },
                    { label: labels.paid, value: report.totalPaid, classes: "border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/30" },
                    { label: labels.balance, value: report.balance, classes: "border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30" },
                ].map(({ label, value, classes }) => (
                    <article key={label} className={`rounded-2xl border p-5 ${classes}`}>
                        <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
                        <p className="mt-2 text-xl font-bold text-slate-900 dark:text-white">{format(value)}</p>
                    </article>
                ))}
            </div>
            <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800">
                <div className="border-b border-slate-200 dark:border-slate-800 p-4"><h2 className="font-semibold text-slate-900 dark:text-white">{labels.invoices}</h2></div>
                <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-sm"><thead className="text-slate-500 dark:text-slate-400"><tr><th className="p-3 text-start">{labels.invoice}</th><th className="p-3 text-start">{labels.date}</th><th className="p-3 text-end">{labels.amount}</th><th className="p-3 text-end">{labels.paid}</th><th className="p-3 text-end">{labels.balance}</th></tr></thead><tbody>{report.invoices.map((invoice) => <tr key={invoice.id} className="border-t border-slate-200 dark:border-slate-800"><td className="p-3">{invoice.invoiceNumber} <span className="text-xs text-slate-500">{translateProfile(locale, invoice.status)}</span></td><td className="p-3">{invoice.issueDate}</td><td className="p-3 text-end">{format(invoice.total)}</td><td className="p-3 text-end">{format(invoice.paid)}</td><td className="p-3 text-end font-semibold">{format(invoice.balance)}</td></tr>)}</tbody></table>{!report.invoices.length && <p className="p-5 text-center text-slate-500 dark:text-slate-400">{labels.noInvoices}</p>}</div>
            </div>
            <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800">
                <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 p-4"><h2 className="font-semibold text-slate-900 dark:text-white">{labels.history}</h2><button type="button" onClick={() => window.print()} className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800">{labels.print}</button></div>
                <div className="overflow-x-auto"><table className="w-full min-w-[540px] text-sm"><thead className="text-slate-500 dark:text-slate-400"><tr><th className="p-3 text-start">{labels.receipt}</th><th className="p-3 text-start">{labels.date}</th><th className="p-3 text-start">{labels.method}</th><th className="p-3 text-end">{labels.amount}</th></tr></thead><tbody>{report.payments.map((payment) => <tr key={payment.id} className="border-t border-slate-200 dark:border-slate-800"><td className="p-3">{payment.receiptNumber}</td><td className="p-3">{payment.paidAt}</td><td className="p-3">{translateProfile(locale, payment.paymentMethod.replaceAll("_", " "))}</td><td className="p-3 text-end font-semibold">{format(payment.amount)}</td></tr>)}</tbody></table>{!report.payments.length && <p className="p-5 text-center text-slate-500 dark:text-slate-400">{labels.noPayments}</p>}</div>
            </div>
        </section>
    );
}

/* ================================================= */
/* STAT CARD                                         */
/* ================================================= */

function StatCard({
    label,
    value,
    tone = "blue",
}: {
    label: string;
    value: string | number;
    tone?: "blue" | "violet" | "amber" | "emerald" | "rose";
}) {
    const t = useProfileText();
    const toneClasses = {
        blue: "border-s-blue-500 bg-blue-50/70 dark:border-s-blue-400 dark:bg-blue-950/30",
        violet: "border-s-violet-500 bg-violet-50/70 dark:border-s-violet-400 dark:bg-violet-950/30",
        amber: "border-s-amber-500 bg-amber-50/70 dark:border-s-amber-400 dark:bg-amber-950/30",
        emerald: "border-s-emerald-500 bg-emerald-50/70 dark:border-s-emerald-400 dark:bg-emerald-950/30",
        rose: "border-s-rose-500 bg-rose-50/70 dark:border-s-rose-400 dark:bg-rose-950/30",
    }[tone];
    return (
        <motion.div
            whileHover={{
                y: -3,
            }}
            transition={{
                duration: 0.2,
            }}
            className={`rounded-2xl border border-slate-200 border-s-4 p-5 dark:border-slate-800 ${toneClasses}`}
        >
            <p className="text-sm text-slate-600 dark:text-slate-300">{t(label)}</p>

            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
        </motion.div>
    );
}

/* ================================================= */
/* OVERVIEW                                          */
/* ================================================= */

function Overview({ profile }: { profile: StudentProfileType }) {
    const t = useProfileText();
    const student = profile.student;

    return (
        <div className="grid gap-6 lg:grid-cols-2">
            <Section title="Personal Information" tone="blue">
                <Info label="First Name" value={student.firstName} />

                <Info label="Middle Name" value={student.middleName} />

                <Info label="Last Name" value={student.lastName} />

                <Info label="Date of Birth" value={student.dateOfBirth} />

                <Info label="Gender" value={student.gender.toLowerCase()} />

                <Info label="Nationality" value={student.nationality} />
            </Section>

            <Section title="Contact Information" tone="emerald">
                <Info label="Phone" value={student.phone} />

                <Info
                    label="Email"
                    value={student.email ?? "Not provided"}
                />

                <Info label="Address" value={student.address} />

                <Info label="City" value={student.city} />

                <Info
                    label="National ID"
                    value={student.nationalId ?? "Not provided"}
                />
            </Section>

            <Section title="School Information" tone="violet">
                {profile.currentEnrollment ? (
                    <>
                        <Info
                            label="Academic Year"
                            value={
                                profile.currentEnrollment.academicYear.name
                            }
                        />

                        <Info
                            label="Class"
                            value={profile.currentEnrollment.class.name}
                        />

                        <Info
                            label="Grade Level"
                            value={String(
                                profile.currentEnrollment.class.gradeLevel,
                            )}
                        />
                    </>
                ) : (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {t("Student is not currently enrolled.")}
                    </p>
                )}
            </Section>

            <Section title="Notes" tone="amber">
                {student.notes ? (
                    <p className="text-sm leading-7 text-slate-700 dark:text-slate-300">{student.notes}</p>
                ) : (
                    <Empty text="No notes available." />
                )}
            </Section>
        </div>
    );
}

/* ================================================= */
/* ACADEMIC                                          */
/* ================================================= */

function Academic({ profile }: { profile: StudentProfileType }) {
    const t = useProfileText();
    return (
        <div className="space-y-6">
            <Section title="Subject Performance">
                <div className="space-y-4">
                    {profile.academic.subjects.length === 0 ? (
                        <Empty text="No academic records yet." />
                    ) : (
                        profile.academic.subjects.map((subject) => (
                            <div key={subject.id} className="space-y-2">
                                <div className="flex min-w-0 items-start justify-between gap-3 text-sm">
                                    <span className="min-w-0 break-words">
                                        {subject.name}
                                    </span>

                                    <span className="text-slate-500 dark:text-slate-400">
                                        {subject.average}%
                                    </span>
                                </div>

                                <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                    <motion.div
                                        initial={{
                                            width: 0,
                                        }}
                                        animate={{
                                            width: `${Math.min(
                                                subject.average,
                                                100,
                                            )}%`,
                                        }}
                                        transition={{
                                            duration: 0.7,
                                        }}
                                        className="h-full rounded-full bg-blue-600 dark:bg-blue-400"
                                    />
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </Section>

            <Section title="Recent Tests & Exams">
                {profile.academic.recentGrades.length === 0 ? (
                    <Empty text="No grades available." />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-150 text-start text-sm">
                            <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                                <tr>
                                    <th className="px-3 py-3">{t("Assessment")}</th>

                                    <th className="px-3 py-3">{t("Subject")}</th>

                                    <th className="px-3 py-3">{t("Score")}</th>

                                    <th className="px-3 py-3">{t("Date")}</th>
                                </tr>
                            </thead>

                            <tbody>
                                {profile.academic.recentGrades.map(
                                    (grade) => (
                                        <tr
                                            key={grade.id}
                                            className="border-b border-slate-200 dark:border-slate-800"
                                        >
                                            <td className="px-3 py-3">
                                                {grade.title}
                                            </td>

                                            <td className="px-3 py-3 text-slate-500 dark:text-slate-400">
                                                {grade.subjectName}
                                            </td>

                                            <td className="px-3 py-3">
                                                {grade.score}/{grade.maxScore}
                                            </td>

                                            <td className="px-3 py-3 text-slate-500 dark:text-slate-400">
                                                {grade.date}
                                            </td>
                                        </tr>
                                    ),
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </Section>
        </div>
    );
}

/* ================================================= */
/* ATTENDANCE                                        */
/* ================================================= */

function Attendance({ profile }: { profile: StudentProfileType }) {
    return (
        <div className="space-y-10">
            <AttendanceRegister
                heading="Daily attendance (school day)"
                recentTitle="Recent daily attendance"
                emptyText="No daily attendance records yet."
                stats={profile.dailyAttendance}
            />

            <AttendanceRegister
                heading="Class attendance (by subject)"
                recentTitle="Recent Attendance"
                emptyText="No attendance records yet."
                stats={profile.attendance}
            />
        </div>
    );
}

function AttendanceRegister({
    heading,
    recentTitle,
    emptyText,
    stats,
}: {
    heading: string;
    recentTitle: string;
    emptyText: string;
    stats: StudentProfileType["attendance"];
}) {
    const t = useProfileText();
    return (
        <div className="space-y-6">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t(heading)}
            </h3>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                    label="Total"
                    value={stats.total}
                />

                <StatCard
                    label="Present"
                    value={stats.present}
                    tone="emerald"
                />

                <StatCard
                    label="Absent"
                    value={stats.absent}
                    tone="rose"
                />

                <StatCard
                    label="Late"
                    value={stats.late}
                    tone="amber"
                />
            </div>

            <Section title={recentTitle}>
                {stats.recent.length === 0 ? (
                    <Empty text={emptyText} />
                ) : (
                    <div className="space-y-2">
                        {stats.recent.map((record) => (
                            <div
                                key={record.id}
                                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-sky-50/60 p-4 dark:border-slate-800 dark:bg-sky-950/20 sm:flex-row sm:items-center sm:justify-between"
                            >
                                <div>
                                    <p className="font-medium">
                                        {record.date}
                                    </p>

                                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                        {record.note ?? t("Attendance recorded")}
                                    </p>
                                </div>

                                <span
                                    className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${
                                        record.status === "present"
                                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200"
                                            : record.status === "absent"
                                                ? "bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200"
                                                : record.status === "late"
                                                    ? "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200"
                                                    : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100"
                                    }`}
                                >
                                    {t(record.status)}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </Section>
        </div>
    );
}

/* ================================================= */
/* PARENTS                                           */
/* ================================================= */

function Parents({ profile }: { profile: StudentProfileType }) {
    return (
        <Section title="Parents & Guardians">
            {profile.parents.length === 0 ? (
                <Empty text="No parents or guardians linked." />
            ) : (
                <div className="grid gap-4 md:grid-cols-2">
                    {profile.parents.map((parent) => (
                        <motion.div
                            key={parent.id}
                            whileHover={{
                                y: -3,
                            }}
                            className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/20"
                        >
                            <h3 className="font-semibold">
                                {parent.name}
                            </h3>

                            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                                {parent.phone}
                            </p>
                        </motion.div>
                    ))}
                </div>
            )}
        </Section>
    );
}

/* ================================================= */
/* HISTORY                                           */
/* ================================================= */

function History({ profile }: { profile: StudentProfileType }) {
    const t = useProfileText();
    return (
        <div className="space-y-6">
            <Section title="Academic History">
                {profile.enrollments.length === 0 ? (
                    <Empty text="No enrollment history." />
                ) : (
                    <div className="space-y-3">
                        {profile.enrollments.map((enrollment) => (
                            <div
                                key={enrollment.id}
                                className="rounded-2xl border border-blue-200 bg-blue-50/60 p-5 dark:border-blue-900/60 dark:bg-blue-950/20"
                            >
                                <div className="flex flex-col justify-between gap-2 sm:flex-row">
                                    <div>
                                        <h3 className="font-semibold">
                                            {enrollment.class.name}
                                        </h3>

                                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                                            {t("Grade")} {enrollment.class.gradeLevel}
                                        </p>
                                    </div>

                                    <span className="text-sm text-slate-500 dark:text-slate-400">
                                        {
                                            enrollment.academicYear
                                                .name
                                        }
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </Section>

            <Section title="Promotion History">
                {profile.promotion.length === 0 ? (
                    <Empty text="No promotion decisions yet." />
                ) : (
                    <div className="space-y-3">
                        {profile.promotion.map((promotion) => (
                            <div
                                key={promotion.id}
                                className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5 dark:border-amber-900/60 dark:bg-amber-950/20"
                            >
                                <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                                    <div>
                                        <p className="font-medium">
                                            {promotion.fromClass.name}

                                            {" → "}

                                            {promotion.toClass?.name ??
                                                "Not promoted"}
                                        </p>

                                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                            {t(promotion.finalDecision.toLowerCase().replaceAll("_", " "))}
                                        </p>
                                    </div>

                                    <span className="text-xs text-slate-500">
                                        {promotion.createdAt}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </Section>

            <Section title="Student Timeline">
                {profile.timeline.length === 0 ? (
                    <Empty text="No timeline events yet." />
                ) : (
                    <div className="relative ms-3 border-s border-slate-200 ps-6 dark:border-slate-800">
                        {profile.timeline.map((event) => (
                            <div
                                key={event.id}
                                className="relative pb-8 last:pb-0"
                            >
                                <div className="absolute -start-8 top-1 h-3 w-3 rounded-full bg-blue-500 ring-4 ring-blue-50 dark:bg-blue-400 dark:ring-blue-950" />

                                <p className="text-xs text-slate-500">
                                    {event.date}
                                </p>

                                <h3 className="mt-1 font-medium">
                                    {t(event.title)}
                                </h3>

                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    {event.id.startsWith("attendance-")
                                        ? `${t("Attendance marked as")} ${t(event.description.replace(/^Attendance marked as\s*/, ""))}`
                                        : event.description.endsWith(" • Academic year")
                                          ? event.description.replace("Academic year", t("Academic year"))
                                          : event.description}
                                </p>
                            </div>
                        ))}
                    </div>
                )}
            </Section>
        </div>
    );
}

/* ================================================= */
/* SHARED COMPONENTS                                 */
/* ================================================= */

function Section({
    title,
    children,
    tone = "slate",
}: {
    title: string;
    children: React.ReactNode;
    tone?: "slate" | "blue" | "emerald" | "violet" | "amber";
}) {
    const t = useProfileText();
    const toneClasses = {
        slate: "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900",
        blue: "border-blue-200 bg-blue-50/40 dark:border-blue-900/60 dark:bg-blue-950/20",
        emerald: "border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/60 dark:bg-emerald-950/20",
        violet: "border-violet-200 bg-violet-50/40 dark:border-violet-900/60 dark:bg-violet-950/20",
        amber: "border-amber-200 bg-amber-50/40 dark:border-amber-900/60 dark:bg-amber-950/20",
    }[tone];
    return (
        <section className={`min-w-0 rounded-2xl border p-4 sm:p-6 ${toneClasses}`}>
            <h2 className="mb-5 text-lg font-semibold text-slate-900 dark:text-white">{t(title)}</h2>

            {children}
        </section>
    );
}

function Info({
    label,
    value,
}: {
    label: string;
    value: string;
}) {
    const t = useProfileText();
    return (
        <div className="flex min-w-0 items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 py-3 last:border-0">
            <span className="shrink-0 text-sm text-slate-500 dark:text-slate-400">
                {t(label)}
            </span>

            <span className="min-w-0 text-right text-sm font-medium wrap-break-words">
                {t(value)}
            </span>
        </div>
    );
}

function Empty({ text }: { text: string }) {
    const t = useProfileText();
    return (
        <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
            {t(text)}
        </div>
    );
}
