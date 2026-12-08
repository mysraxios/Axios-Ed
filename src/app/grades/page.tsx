import {
    requirePermission,
} from "@/auth/session"
import {
    getStudentFullName,
} from "@/lib/student-name"
import {
    getSchoolDB,
    getActiveAcademicYear,
} from "@/db"
import GradesManager from "@/components/grades/GradesManager"
import { getLocale } from "@/lib/i18n/server"
import {
    gradesUiTranslations,
    localeDirections,
} from "@/lib/i18n/translations"


export default async function GradesPage({
    searchParams,
}: {
    searchParams: Promise<{
        classId?: string
    }>
}) {
    await requirePermission("grades.read")

    const db = await getSchoolDB()

    const year =
        await getActiveAcademicYear()

    const locale = await getLocale()
    const labels = gradesUiTranslations[locale]

    const params =
        await searchParams

    const classId =
        params.classId

    // =========================================================
    // Load classes and subjects
    // =========================================================

    const [
        classes,
        subjects,
    ] = await Promise.all([
        db.query.schoolClases.findMany(),

        db.query.subjects.findMany(),
    ])

    // =========================================================
    // Students of selected class
    // =========================================================

    const enrollments =
        classId
            ? await db.query.studentEnrollments.findMany({
                where: (enrollment, { and, eq }) =>
                    and(
                        eq(
                            enrollment.classId,
                            classId,
                        ),

                        eq(
                            enrollment.academicYearId,
                            year.id,
                        ),
                    ),

                with: {
                    student: true,
                },
            })
            : []

    // =========================================================
    // Load assessments
    // =========================================================

    const [
        tests,
        exams,
    ] = await Promise.all([
        db.query.tests.findMany({
            where: (test, { and, eq }) =>
                and(
                    eq(
                        test.academicYearId,
                        year.id,
                    ),

                    ...(classId
                        ? [
                            eq(
                                test.classId,
                                classId,
                            ),
                        ]
                        : []),
                ),
        }),

        db.query.exams.findMany({
            where: (exam, { and, eq }) =>
                and(
                    eq(
                        exam.academicYearId,
                        year.id,
                    ),

                    ...(classId
                        ? [
                            eq(
                                exam.classId,
                                classId,
                            ),
                        ]
                        : []),
                ),
        }),
    ])

    // =========================================================
    // Existing grades
    //
    // We only need grades belonging to the selected
    // students/enrollments.
    // =========================================================

    const enrollmentIds =
        enrollments.map(
            (enrollment) =>
                enrollment.id,
        )

    const existingGrades =
        enrollmentIds.length > 0
            ? await db.query.grades.findMany({
                where: (grade, { inArray }) =>
                    inArray(
                        grade.studentEnrollmentId,
                        enrollmentIds,
                    ),
            })
            : []

    // =========================================================
    // Build completed grade lookup
    //
    // test:<testId>:<enrollmentId>
    // exam:<examId>:<enrollmentId>
    // =========================================================

    const completedGrades =
        new Set<string>()

    for (const grade of existingGrades) {
        if (grade.testId) {
            completedGrades.add(
                `test:${grade.testId}:${grade.studentEnrollmentId}`,
            )
        }

        if (grade.examId) {
            completedGrades.add(
                `exam:${grade.examId}:${grade.studentEnrollmentId}`,
            )
        }
    }

    // =========================================================
    // Convert assessments
    //
    // IMPORTANT:
    // An assessment stays visible until ALL students
    // have a grade.
    //
    // Each assessment also receives only the students
    // who still need a grade.
    // =========================================================

    const assessments = [
    ...tests.map((test) => {
        const pendingEnrollments =
            enrollments.filter(
                (enrollment) =>
                    !completedGrades.has(
                        `test:${test.id}:${enrollment.id}`,
                    ),
            )

        return {
            ...test,

            kind: "test" as const,

            pendingEnrollments:
                pendingEnrollments.map(
                    (enrollment) => ({
                        id: enrollment.id,

                        student: {
                            name: getStudentFullName(
                                enrollment.student,
                            ),
                        },
                    }),
                ),
        }
    }),

    ...exams.map((exam) => {
        const pendingEnrollments =
            enrollments.filter(
                (enrollment) =>
                    !completedGrades.has(
                        `exam:${exam.id}:${enrollment.id}`,
                    ),
            )

        return {
            ...exam,

            kind: "exam" as const,

            pendingEnrollments:
                pendingEnrollments.map(
                    (enrollment) => ({
                        id: enrollment.id,

                        student: {
                            name: getStudentFullName(
                                enrollment.student,
                            ),
                        },
                    }),
                ),
        }
    }),
]
        // =====================================================
        // Remove fully completed assessments
        // =====================================================
        .filter(
            (assessment) =>
                assessment.pendingEnrollments
                    .length > 0,
        )

    // =========================================================
    // Render
    // =========================================================

    return (
        <main
            dir={localeDirections[locale]}
            className="min-h-dvh bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:p-6 lg:p-8"
        >
            <div className="mx-auto max-w-7xl">
                <header className="mb-6">
                    <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
                        {labels.title}
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400">
                        {labels.description}
                    </p>
                </header>

                <div className="grid min-w-0 gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
                    <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <div className="flex items-center justify-between gap-3 px-2 py-2">
                            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                                {labels.classes}
                            </h2>
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                {classes.length}
                            </span>
                        </div>

                        <nav aria-label={labels.classes} className="mt-2 space-y-1">
                            {classes.map(
                                (schoolClass) => (
                                    <a
                                        key={
                                            schoolClass.id
                                        }
                                        href={`/grades?classId=${schoolClass.id}`}
                                        aria-current={schoolClass.id === classId ? "page" : undefined}
                                        className={`flex min-h-11 items-center rounded-xl px-3 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
                                            schoolClass.id ===
                                            classId
                                                ? "bg-blue-600 text-white shadow-sm active:bg-blue-700"
                                                : "text-slate-700 hover:bg-slate-100 hover:text-slate-950 active:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white dark:active:bg-slate-700"
                                        }`}
                                    >
                                        {
                                            schoolClass.name
                                        }
                                    </a>
                                ),
                            )}
                        </nav>
                    </aside>

                    <GradesManager
                        hasSelectedClass={Boolean(classId)}
                        assessments={
                            classId
                                ? assessments
                                : []
                        }

                        subjects={subjects}
                    />
                </div>
            </div>
        </main>
    )
}
