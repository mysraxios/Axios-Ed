import { and, desc, eq, inArray } from "drizzle-orm"

import { requirePermission } from "@/auth/session"
import { getSchoolDB } from "@/db"
import StudentProfile from "@/components/students/StudentProfile"
import {
    grades,
    students,
    teacherAssignments,
    classHeads,
    departmentHeads,
    studentInvoices,
    studentPayments,
    paymentAllocations,
    dailyAttendance,
} from "@/db/schema"
import { canViewStudent } from "@/auth/authorization"
import type { Role } from "@/auth/permissions"
import { notFound } from "next/navigation"
import { getLocale } from "@/lib/i18n/server"
import { localeDirections } from "@/lib/i18n/translations"

type Props = {
    params: Promise<{
        id: string
    }>
}

export default async function StudentProfilePage({
    params,
}: Props) {
    const session = await requirePermission("students.read")
    const role = session.user.schoolRole as Role
    const locale = await getLocale()

    const { id } = await params

    const db = await getSchoolDB()

    const student =
        await db.query.students.findFirst({
            where: eq(students.id, id),

            with: {
                enrollments: {
                    with: {
                        class: true,
                        academicYear: true,
                    },
                },

                parentStudents: {
                    with: {
                        parent: true,
                    },
                },
            },
        })

    if (!student) notFound()

    if (!(await canViewStudent({ id: session.user.id, role }, id))) notFound()

    let visibleEnrollments = student.enrollments
    let allowedSubjectIds: Set<string> | null = null
    if (role === "teacher") {
        const assignments = await db.query.teacherAssignments.findMany({
            where: eq(teacherAssignments.teacherId, session.user.id),
        })
        allowedSubjectIds = new Set(assignments.map((assignment) => assignment.subjectId))
        visibleEnrollments = visibleEnrollments.filter((enrollment) => assignments.some((assignment) =>
            assignment.classId === enrollment.classId && assignment.academicYearId === enrollment.academicYearId
        ))
    } else if (role === "head_of_class") {
        const assignments = await db.query.classHeads.findMany({ where: eq(classHeads.userId, session.user.id) })
        visibleEnrollments = visibleEnrollments.filter((enrollment) => assignments.some((assignment) =>
            assignment.classId === enrollment.classId && assignment.academicYearId === enrollment.academicYearId
        ))
    } else if (role === "head_of_department") {
        const assignments = await db.query.departmentHeads.findMany({ where: eq(departmentHeads.userId, session.user.id) })
        const departmentIds = new Set(assignments.map((assignment) => assignment.departmentId))
        const subjectRows = await db.query.subjects.findMany()
        allowedSubjectIds = new Set(subjectRows.filter((subject) => subject.departmentId && departmentIds.has(subject.departmentId)).map((subject) => subject.id))
        const requiredSubjects = await db.query.coreSubjects.findMany()
        visibleEnrollments = visibleEnrollments.filter((enrollment) =>
            assignments.some((assignment) => assignment.academicYearId === enrollment.academicYearId) &&
            requiredSubjects.some((required) => required.academicYearId === enrollment.academicYearId && required.classId === enrollment.classId && allowedSubjectIds!.has(required.subjectId))
        )
    }

    // Financial information is restricted to school leadership and finance staff.
    // It is read-only here; all payment writes remain in the Finance module.
    let financialReport: {
        currencyCode: string;
        currencyScale: number;
        invoices: { id: string; invoiceNumber: string; issueDate: string; total: number; paid: number; balance: number; status: string }[];
        payments: { id: string; receiptNumber: string; paidAt: string; amount: number; paymentMethod: string; status: string }[];
        totalInvoiced: number;
        totalPaid: number;
        balance: number;
    } | null = null;

    if (["principal", "deputy", "accountant"].includes(role)) {
        const enrollmentIds = student.enrollments.map((enrollment) => enrollment.id);
        const [financeConfig, invoiceRows, paymentRows] = await Promise.all([
            db.query.financeSettings.findFirst(),
            enrollmentIds.length ? db.select().from(studentInvoices).where(inArray(studentInvoices.enrollmentId, enrollmentIds)).orderBy(desc(studentInvoices.issueDate)) : Promise.resolve([]),
            enrollmentIds.length ? db.select().from(studentPayments).where(inArray(studentPayments.enrollmentId, enrollmentIds)).orderBy(desc(studentPayments.paidAt)) : Promise.resolve([]),
        ]);
        const allocationRows = invoiceRows.length
            ? await db.select({ invoiceId: paymentAllocations.invoiceId, amount: paymentAllocations.amount })
                .from(paymentAllocations)
                .innerJoin(studentPayments, eq(paymentAllocations.paymentId, studentPayments.id))
                .where(and(inArray(paymentAllocations.invoiceId, invoiceRows.map((invoice) => invoice.id)), eq(studentPayments.status, "posted")))
            : [];
        const reportInvoices = invoiceRows.filter((invoice) => invoice.status !== "draft").map((invoice) => {
            const paid = allocationRows.filter((row) => row.invoiceId === invoice.id).reduce((sum, row) => sum + Number(row.amount), 0);
            return { id: invoice.id, invoiceNumber: invoice.invoiceNumber, issueDate: invoice.issueDate, total: invoice.total, paid, balance: invoice.status === "void" ? 0 : Math.max(0, invoice.total - paid), status: invoice.status };
        });
        financialReport = {
            currencyCode: financeConfig?.currencyCode ?? "SDG",
            currencyScale: financeConfig?.currencyScale ?? 2,
            invoices: reportInvoices,
            payments: paymentRows.filter((payment) => payment.status === "posted").map((payment) => ({ id: payment.id, receiptNumber: payment.receiptNumber, paidAt: payment.paidAt, amount: payment.amount, paymentMethod: payment.paymentMethod, status: payment.status })),
            totalInvoiced: reportInvoices.filter((invoice) => invoice.status === "issued").reduce((sum, invoice) => sum + invoice.total, 0),
            totalPaid: paymentRows.filter((payment) => payment.status === "posted").reduce((sum, payment) => sum + payment.amount, 0),
            balance: reportInvoices.reduce((sum, invoice) => sum + invoice.balance, 0),
        };
    }

    /*
     * The enrollments relation is used in its existing order.
     * We do not introduce a new promotion relation here.
     */
    const currentEnrollment =
        visibleEnrollments[0] ?? null

    /*
     * Attendance
     */
    const attendanceRecordsRaw =
        currentEnrollment
            ? await db.query.attendance.findMany({
                  where: (
                      attendance,
                      { eq },
                  ) =>
                      eq(
                          attendance.studentEnrollmentId,
                          currentEnrollment.id,
                      ),
                  orderBy: (
                      attendance,
                      { desc },
                  ) => desc(attendance.date),
              })
            : []
    const attendanceRecords = allowedSubjectIds
        ? attendanceRecordsRaw.filter((record) => allowedSubjectIds!.has(record.subjectId))
        : attendanceRecordsRaw

    const attendanceTotal =
        attendanceRecords.length

    const attendancePresent =
        attendanceRecords.filter(
            (record) =>
                record.status === "present",
        ).length

    const attendanceAbsent =
        attendanceRecords.filter(
            (record) =>
                record.status === "absent",
        ).length

    const attendanceLate =
        attendanceRecords.filter(
            (record) =>
                record.status === "late",
        ).length

    const attendanceRate =
        attendanceTotal > 0
            ? Math.round(
                  (attendancePresent /
                      attendanceTotal) *
                      100,
              )
            : 0

    const recentAttendance =
        attendanceRecords
            .slice(0, 10)
            .map((record) => ({
                id: record.id,
                date: String(record.date),
                status: record.status,
                note: record.note ?? null,
            }))

    /*
     * Daily (school-day) register. Separate from the class attendance above.
     * Department heads are scoped by subject, so they do not see the school-day register.
     */
    const dailyRecords =
        currentEnrollment && role !== "head_of_department"
            ? await db
                .select()
                .from(dailyAttendance)
                .where(eq(dailyAttendance.studentEnrollmentId, currentEnrollment.id))
                .orderBy(desc(dailyAttendance.date))
            : []

    const dailyCount = (status: string) =>
        dailyRecords.filter((record) => record.status === status).length

    const dailyPresent = dailyCount("present")

    const dailyAttendanceProfile = {
        rate:
            dailyRecords.length > 0
                ? Math.round((dailyPresent / dailyRecords.length) * 100)
                : 0,
        total: dailyRecords.length,
        present: dailyPresent,
        absent: dailyCount("absent"),
        late: dailyCount("late"),
        recent: dailyRecords.slice(0, 10).map((record) => ({
            id: record.id,
            date: String(record.date),
            status: record.status,
            note: record.note ?? null,
        })),
    }

    /*
     * Grades
     */
    const gradeRecordsRaw =
        currentEnrollment
            ? await db.query.grades.findMany({
                  where: eq(
                      grades.studentEnrollmentId,
                      currentEnrollment.id,
                  ),
                  with: {
                      test: {
                          with: {
                              subject: true,
                          },
                      },
                      exam: {
                          with: {
                              subject: true,
                          },
                      },
                  },
                  orderBy: desc(
                      grades.updatedAt,
                  ),
              })
            : []
    const gradeRecords = allowedSubjectIds
        ? gradeRecordsRaw.filter((grade) => {
            const subjectId = grade.test?.subjectId ?? grade.exam?.subjectId
            return !!subjectId && allowedSubjectIds!.has(subjectId)
        })
        : gradeRecordsRaw

    /*
     * Academic average
     */
    const academicValues =
        gradeRecords
            .map((grade) => {
                const assessment =
                    grade.test ??
                    grade.exam

                if (!assessment) {
                    return null
                }

                const maxScore =
                    Number(
                        assessment.maxScore,
                    )

                if (!maxScore) {
                    return null
                }

                return (
                    (Number(grade.score) /
                        maxScore) *
                    100
                )
            })
            .filter(
                (
                    value,
                ): value is number =>
                    value !== null &&
                    Number.isFinite(value),
            )

    const academicAverage =
        academicValues.length > 0
            ? Math.round(
                  academicValues.reduce(
                      (sum, value) =>
                          sum + value,
                      0,
                  ) /
                      academicValues.length,
              )
            : 0

    /*
     * Subject performance
     */
    const subjectMap = new Map<
        string,
        {
            id: string
            name: string
            total: number
            count: number
        }
    >()

    for (const grade of gradeRecords) {
        const assessment =
            grade.test ??
            grade.exam

        const subject =
            grade.test?.subject ??
            grade.exam?.subject

        if (!assessment || !subject) {
            continue
        }

        const maxScore =
            Number(assessment.maxScore)

        if (!maxScore) {
            continue
        }

        const percentage =
            (Number(grade.score) /
                maxScore) *
            100

        const existing =
            subjectMap.get(subject.id)

        if (existing) {
            existing.total += percentage
            existing.count += 1
        } else {
            subjectMap.set(subject.id, {
                id: subject.id,
                name: subject.name,
                total: percentage,
                count: 1,
            })
        }
    }

    const subjects =
        Array.from(
            subjectMap.values(),
        ).map((subject) => ({
            id: subject.id,
            name: subject.name,
            average: Math.round(
                subject.total /
                    subject.count,
            ),
        }))

    /*
     * Recent grades
     */
    const recentGrades =
        gradeRecords
            .slice(0, 10)
            .map((grade) => {
                const assessment =
                    grade.test ??
                    grade.exam

                if (!assessment) {
                    return null
                }

                const subject =
                    grade.test?.subject ??
                    grade.exam?.subject

                return {
                    id: grade.id,
                    title:
                        assessment.name,
                    subjectName:
                        subject?.name ??
                        "Unknown subject",
                    score: Number(
                        grade.score,
                    ),
                    maxScore: Number(
                        assessment.maxScore,
                    ),
                    date: String(
                        grade.updatedAt,
                    ),
                }
            })
            .filter(
                (
                    record,
                ): record is NonNullable<
                    typeof record
                > => record !== null,
            )

    /*
     * Parents
     */
    const parents =
        (role === "principal" || role === "deputy" || role === "head_of_class" || role === "student" || role === "parent" ? student.parentStudents : []).map(
            (relation) => ({
                id: relation.parent.id,
                name:
                    relation.parent.name,
                // SA-12: a parent sees their own contact details, not other guardians'.
                phone:
                    role === "parent" &&
                        relation.parent.userId !== session.user.id
                        ? ""
                        : relation.parent.phone,
            }),
        )

    /*
     * Enrollment history
     */
   const enrollments = visibleEnrollments
    .filter(
        (
            enrollment,
        ): enrollment is typeof enrollment & {
            academicYear: NonNullable<
                typeof enrollment.academicYear
            >
        } =>
            enrollment.academicYear !== null,
    )
    .map((enrollment) => ({
        id: enrollment.id,

        class: {
            name: enrollment.class.name,
            gradeLevel:
                enrollment.class.gradeLevel,
        },

        academicYear: {
            name:
                enrollment.academicYear.name,
        },
    }))

    /*
     * Timeline
     *
     * There is no promotions relation in the
     * current schema, so timeline uses the
     * real enrollment, attendance and grade data.
     */
    const timeline = [
        ...visibleEnrollments.map(
            (enrollment) => ({
                id: `enrollment-${enrollment.id}`,

                date:
                    enrollment.academicYear
                        ?.startDate ??
                    "",

                title: "Enrollment",

                description:
                    `${enrollment.class.name} • ` +
                    `${
                        enrollment
                            .academicYear
                            ?.name ??
                        "Academic year"
                    }`,
            }),
        ),

        ...recentAttendance.map(
            (record) => ({
                id: `attendance-${record.id}`,
                date: record.date,
                title: "Class attendance",
                description:
                    `Attendance marked as ${record.status}`,
            }),
        ),

        ...recentGrades.map(
            (record) => ({
                id: `grade-${record.id}`,
                date: record.date,
                title: record.title,
                description:
                    `${record.subjectName}: ` +
                    `${record.score}/${record.maxScore}`,
            }),
        ),
    ]
        .filter(
            (record) => Boolean(record.date),
        )
        .sort(
            (a, b) =>
                new Date(
                    b.date,
                ).getTime() -
                new Date(
                    a.date,
                ).getTime(),
        )
        .slice(0, 50)

    /*
     * Student Profile data
     */
   const profile = {
    student: {
        id: student.id,
        admissionNumber: student.admissionNumber,
        firstName: student.firstName,
        middleName: student.middleName,
        lastName: student.lastName,
        dateOfBirth: student.dateOfBirth,
        gender: student.gender,
        nationality: student.nationality,
        nationalId: student.nationalId,
        photo: student.photo,
        phone: student.phone,
        email: student.email,
        address: student.address,
        city: student.city,
        status: student.status,
        notes: student.notes,
    },

    currentEnrollment:
        currentEnrollment &&
        currentEnrollment.academicYear
            ? {
                  class: {
                      name:
                          currentEnrollment.class.name,
                      gradeLevel:
                          currentEnrollment.class.gradeLevel,
                  },

                  academicYear: {
                      name:
                          currentEnrollment
                              .academicYear.name,
                  },
              }
            : null,

    attendance: {
        rate: attendanceRate,
        total: attendanceTotal,
        present: attendancePresent,
        absent: attendanceAbsent,
        late: attendanceLate,
        recent: recentAttendance,
    },

    dailyAttendance: dailyAttendanceProfile,

    academic: {
        average: academicAverage,
        subjects,
        recentGrades,
    },

    parents,

    enrollments,

    promotion: [],
    financial: financialReport,

    timeline,
}

    return (
        <main dir={localeDirections[locale]} className="min-h-dvh bg-slate-50 px-4 py-6 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:px-8">
            <div className="mx-auto w-full max-w-7xl">
                <StudentProfile
                    profile={profile}
                />
            </div>
        </main>
    )
}
