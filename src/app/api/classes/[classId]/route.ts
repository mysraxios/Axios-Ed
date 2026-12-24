import { NextResponse } from "next/server"
import { and, eq, inArray } from "drizzle-orm"

import { getSchoolDB } from "@/db"
import {
    academicYears,
    schoolClases,
    studentEnrollments,
    students,
    attendance,
    dailyAttendance,
    sessionStudentAttendance,
    grades,
    exams,
    tests,
    coreSubjects,
    subjects,
    teacherAssignments,
    classHeads,
    departmentHeads,
    promotionDecisions,
} from "@/db/schema"

import {
    requireApiPermission,
    ApiAuthorizationError,
} from "@/auth/api-authorization"

type RouteContext = {
    params: Promise<{ classId: string }>
}

function errorResponse(error: unknown) {
    if (error instanceof ApiAuthorizationError) {
        return NextResponse.json(
            { error: error.message },
            { status: error.status },
        )
    }

    console.error("CLASS OVERVIEW ERROR:", error)

    return NextResponse.json(
        { error: "Failed to load class overview" },
        { status: 500 },
    )
}

export async function GET(
    request: Request,
    context: RouteContext,
) {
    try {
        const session = await requireApiPermission(
            request,
            "results.read",
        )

        const { classId } = await context.params
        const { searchParams } = new URL(request.url)

        const academicYearId =
            searchParams.get("academicYearId")

        if (!academicYearId) {
            return NextResponse.json(
                { error: "academicYearId is required" },
                { status: 400 },
            )
        }

        const db = await getSchoolDB()
        const role = session.user.schoolRole
        const userId = session.user.id

        const [schoolClass, academicYear] =
            await Promise.all([
                db.query.schoolClases.findFirst({
                    where: eq(schoolClases.id, classId),
                }),

                db.query.academicYears.findFirst({
                    where: eq(
                        academicYears.id,
                        academicYearId,
                    ),
                }),
            ])

        if (!schoolClass || !academicYear) {
            return NextResponse.json(
                { error: "Class or academic year not found" },
                { status: 404 },
            )
        }

        // --------------------------------------------------
        // Server-side class access
        // --------------------------------------------------

        let allowedSubjectIds: string[] | null = null
        let canAccessClass = false

        if (
            role === "principal" ||
            role === "deputy"
        ) {
            canAccessClass = true
        }

        else if (role === "teacher") {
            const assignments =
                await db.query.teacherAssignments.findMany({
                    where: and(
                        eq(
                            teacherAssignments.teacherId,
                            userId,
                        ),
                        eq(
                            teacherAssignments.classId,
                            classId,
                        ),
                        eq(
                            teacherAssignments.academicYearId,
                            academicYearId,
                        ),
                    ),
                })

            canAccessClass = assignments.length > 0

            allowedSubjectIds = assignments.map(
                item => item.subjectId,
            )
        }

        else if (role === "head_of_class") {
            const assignment =
                await db.query.classHeads.findFirst({
                    where: and(
                        eq(classHeads.userId, userId),
                        eq(classHeads.classId, classId),
                        eq(
                            classHeads.academicYearId,
                            academicYearId,
                        ),
                    ),
                })

            canAccessClass = Boolean(assignment)
        }

        else if (role === "head_of_department") {
            const departmentAssignments =
                await db.query.departmentHeads.findMany({
                    where: and(
                        eq(departmentHeads.userId, userId),
                        eq(
                            departmentHeads.academicYearId,
                            academicYearId,
                        ),
                    ),
                })

            const departmentIds =
                departmentAssignments.map(
                    item => item.departmentId,
                )

            if (departmentIds.length > 0) {
                const departmentSubjects =
                    await db.query.subjects.findMany()

                allowedSubjectIds =
                    departmentSubjects
                        .filter(
                            subject =>
                                subject.departmentId &&
                                departmentIds.includes(
                                    subject.departmentId,
                                ),
                        )
                        .map(subject => subject.id)

                const classCoreSubjects =
                    await db.query.coreSubjects.findMany({
                        where: and(
                            eq(
                                coreSubjects.classId,
                                classId,
                            ),
                            eq(
                                coreSubjects.academicYearId,
                                academicYearId,
                            ),
                        ),
                    })

                canAccessClass =
                    classCoreSubjects.some(
                        item =>
                            allowedSubjectIds?.includes(
                                item.subjectId,
                            ),
                    )
            }
        }

        if (!canAccessClass) {
            return NextResponse.json(
                { error: "Forbidden" },
                { status: 403 },
            )
        }

        // --------------------------------------------------
        // Class enrollments
        // --------------------------------------------------

        const enrollments =
            await db.query.studentEnrollments.findMany({
                where: and(
                    eq(
                        studentEnrollments.classId,
                        classId,
                    ),
                    eq(
                        studentEnrollments.academicYearId,
                        academicYearId,
                    ),
                ),
                with: {
                    student: true,
                },
            })

        const enrollmentIds =
            enrollments.map(item => item.id)

        // --------------------------------------------------
        // Academic data
        // --------------------------------------------------

        const [
            allCoreSubjects,
            allExams,
            allTests,
            allSubjects,
            allPromotionDecisions,
            attendanceRows,
            dailyRows,
            sessionRows,
            gradeRows,
        ] = await Promise.all([
            db.query.coreSubjects.findMany({
                where: and(
                    eq(coreSubjects.classId, classId),
                    eq(
                        coreSubjects.academicYearId,
                        academicYearId,
                    ),
                ),
            }),

            db.query.exams.findMany({
                where: and(
                    eq(exams.classId, classId),
                    eq(
                        exams.academicYearId,
                        academicYearId,
                    ),
                ),
            }),

            db.query.tests.findMany({
                where: and(
                    eq(tests.classId, classId),
                    eq(
                        tests.academicYearId,
                        academicYearId,
                    ),
                ),
            }),

            db.query.subjects.findMany(),

            db.query.promotionDecisions.findMany({
                where: and(
                    eq(
                        promotionDecisions.fromClassId,
                        classId,
                    ),
                    eq(
                        promotionDecisions.academicYearId,
                        academicYearId,
                    ),
                ),
            }),

            enrollmentIds.length
                ? db.query.attendance.findMany({
                    where: inArray(
                        attendance.studentEnrollmentId,
                        enrollmentIds,
                    ),
                })
                : Promise.resolve([]),

            // Daily (school-day) register for this class's enrollments.
            enrollmentIds.length
                ? db.select({ status: dailyAttendance.status })
                    .from(dailyAttendance)
                    .where(inArray(dailyAttendance.studentEnrollmentId, enrollmentIds))
                : Promise.resolve([]),

            // Timetable-session attendance for this class's enrollments.
            enrollmentIds.length
                ? db.select({ status: sessionStudentAttendance.status })
                    .from(sessionStudentAttendance)
                    .where(inArray(sessionStudentAttendance.studentEnrollmentId, enrollmentIds))
                : Promise.resolve([]),

            enrollmentIds.length
                ? db.query.grades.findMany({
                    where: inArray(
                        grades.studentEnrollmentId,
                        enrollmentIds,
                    ),
                })
                : Promise.resolve([]),
        ])

        // --------------------------------------------------
        // Apply department / teacher subject scope
        // --------------------------------------------------

        const visibleCoreSubjects =
            allCoreSubjects.filter(
                item =>
                    !allowedSubjectIds ||
                    allowedSubjectIds.includes(
                        item.subjectId,
                    ),
            )

        const visibleExams =
            allExams.filter(
                item =>
                    !allowedSubjectIds ||
                    allowedSubjectIds.includes(
                        item.subjectId,
                    ),
            )

        const visibleTests =
            allTests.filter(
                item =>
                    !allowedSubjectIds ||
                    allowedSubjectIds.includes(
                        item.subjectId,
                    ),
            )

        const visibleSubjectIds =
            visibleCoreSubjects.map(
                item => item.subjectId,
            )

        const visibleSubjects =
            allSubjects.filter(
                item =>
                    visibleSubjectIds.includes(item.id),
            )

        const visibleFinalExams =
            visibleExams.filter(
                item =>
                    String(item.type)
                        .trim()
                        .toLowerCase() === "final",
            )

        // --------------------------------------------------
        // Final academic performance
        // Same final-exam / core-subject structure used
        // by the existing results and promotion workflows.
        // --------------------------------------------------

        const finalExamIds =
            visibleFinalExams.map(item => item.id)

        const finalGrades =
            gradeRows.filter(
                item =>
                    item.examId &&
                    finalExamIds.includes(item.examId),
            )

        const studentResults = enrollments.map(
            enrollment => {
                const studentGrades =
                    finalGrades.filter(
                        item =>
                            item.studentEnrollmentId ===
                            enrollment.id,
                    )

                let earned = 0
                let possible = 0
                let completedSubjects = 0

                const missingExams: string[] = []
                const missingGrades: string[] = []

                for (const coreSubject of visibleCoreSubjects) {
                    const exam =
                        visibleFinalExams.find(
                            item =>
                                item.subjectId ===
                                coreSubject.subjectId,
                        )

                    const subject =
                        visibleSubjects.find(
                            item =>
                                item.id ===
                                coreSubject.subjectId,
                        )

                    if (!exam) {
                        missingExams.push(
                            subject?.name ?? "Unknown subject",
                        )
                        continue
                    }

                    const grade =
                        studentGrades.find(
                            item =>
                                item.examId === exam.id,
                        )

                    if (!grade) {
                        missingGrades.push(
                            subject?.name ?? "Unknown subject",
                        )
                        continue
                    }

                    earned += grade.score
                    possible += exam.maxScore
                    completedSubjects++
                }

                const percentage =
                    possible > 0
                        ? Number(
                            (
                                earned / possible * 100
                            ).toFixed(2),
                        )
                        : null

                return {
                    enrollmentId: enrollment.id,
                    studentId: enrollment.studentId,
                    studentName: [
                        enrollment.student.firstName,
                        enrollment.student.middleName,
                        enrollment.student.lastName,
                    ].filter(Boolean).join(" "),
                    earned,
                    possible,
                    percentage,
                    completedSubjects,
                    requiredSubjects:
                        visibleCoreSubjects.length,
                    missingExams,
                    missingGrades,
                    complete:
                        missingExams.length === 0 &&
                        missingGrades.length === 0,
                }
            },
        )

        const completeResults =
            studentResults.filter(
                item => item.complete && item.percentage !== null,
            )

        const academicAverage =
            completeResults.length > 0
                ? Number(
                    (
                        completeResults.reduce(
                            (sum, item) =>
                                sum + (item.percentage ?? 0),
                            0,
                        ) / completeResults.length
                    ).toFixed(2),
                )
                : null

        const incompleteResults =
            studentResults.filter(
                item => !item.complete,
            ).length

        // --------------------------------------------------
        // Subject performance
        // --------------------------------------------------

        const subjectPerformance =
            visibleCoreSubjects.map(coreSubject => {
                const exam =
                    visibleFinalExams.find(
                        item =>
                            item.subjectId ===
                            coreSubject.subjectId,
                    )

                const subject =
                    visibleSubjects.find(
                        item =>
                            item.id === coreSubject.subjectId,
                    )

                if (!exam) {
                    return {
                        subjectId: coreSubject.subjectId,
                        subjectName:
                            subject?.name ?? "Unknown subject",
                        average: null,
                        completed: 0,
                        missingExam: true,
                    }
                }

                const subjectGrades =
                    finalGrades.filter(
                        item => item.examId === exam.id,
                    )

                const earnedScore =
                    subjectGrades.reduce(
                        (sum, item) => sum + item.score,
                        0,
                    )

                const possibleScore =
                    subjectGrades.length * exam.maxScore

                return {
                    subjectId: coreSubject.subjectId,
                    subjectName:
                        subject?.name ?? "Unknown subject",
                    average:
                        possibleScore > 0
                            ? Number(
                                (
                                    earnedScore /
                                    possibleScore *
                                    100
                                ).toFixed(2),
                            )
                            : null,
                    completed: subjectGrades.length,
                    missingExam: false,
                }
            })

        // --------------------------------------------------
        // Three separate registers (never added together):
        //  - attendance        -> subject attendance (legacy key, kept for compatibility)
        //  - dailyAttendance   -> school-day register (daily_attendance)
        //  - sessionAttendance -> timetable sessions (session_student_attendance)
        // --------------------------------------------------

        const summarizeStatuses = (rows: { status: string }[]) => {
            const summary = {
                total: rows.length,
                present: rows.filter(item => item.status === "present").length,
                absent: rows.filter(item => item.status === "absent").length,
                late: rows.filter(item => item.status === "late").length,
                excused: rows.filter(item => item.status === "excused").length,
            }

            return {
                summary,
                rate:
                    summary.total > 0
                        ? Number((summary.present / summary.total * 100).toFixed(2))
                        : null,
                available: summary.total > 0,
            }
        }

        const dailySummary = summarizeStatuses(dailyRows)
        const sessionSummary = summarizeStatuses(sessionRows)

        // --------------------------------------------------
        // Subject attendance records
        // --------------------------------------------------

        const attendanceSummary = {
            total: attendanceRows.length,
            present: attendanceRows.filter(
                item => item.status === "present",
            ).length,
            absent: attendanceRows.filter(
                item => item.status === "absent",
            ).length,
            late: attendanceRows.filter(
                item => item.status === "late",
            ).length,
            excused: attendanceRows.filter(
                item => item.status === "excused",
            ).length,
        }

        const attendanceRate =
            attendanceSummary.total > 0
                ? Number(
                    (
                        attendanceSummary.present /
                        attendanceSummary.total *
                        100
                    ).toFixed(2),
                )
                : null

        // --------------------------------------------------
        // Promotion decisions
        // These are stored final administrative decisions.
        // --------------------------------------------------

        const promotionSummary = {
            decided: allPromotionDecisions.length,
            promoted: allPromotionDecisions.filter(
                item =>
                    item.finalDecision === "promote",
            ).length,
            retained: allPromotionDecisions.filter(
                item =>
                    item.finalDecision === "retain",
            ).length,
            graduated: allPromotionDecisions.filter(
                item =>
                    item.finalDecision === "graduate",
            ).length,
            pending:
                enrollments.length -
                allPromotionDecisions.length,
        }

        const decidedCount =
            promotionSummary.promoted +
            promotionSummary.retained +
            promotionSummary.graduated

        const promotionSuccessRate =
            decidedCount > 0
                ? Number(
                    (
                        (
                            promotionSummary.promoted +
                            promotionSummary.graduated
                        ) / decidedCount * 100
                    ).toFixed(2),
                )
                : null

        // --------------------------------------------------
        // Assessment overview
        // --------------------------------------------------

        const visibleTestIds =
            visibleTests.map(item => item.id)

        const testGrades =
            gradeRows.filter(
                item =>
                    item.testId &&
                    visibleTestIds.includes(item.testId),
            )

        return NextResponse.json({
            class: schoolClass,

            academicYear,

            students: {
                total: enrollments.length,
                results: studentResults,
            },

            academicPerformance: {
                average: academicAverage,
                completedStudents: completeResults.length,
                incompleteStudents: incompleteResults,
                subjects: subjectPerformance,
            },

            // Subject attendance (legacy key, kept for compatibility)
            attendance: {
                source: "subject_attendance",
                summary: attendanceSummary,
                rate: attendanceRate,
                available:
                    attendanceRows.length > 0,
            },

            // School-day register
            dailyAttendance: {
                source: "daily_attendance",
                ...dailySummary,
            },

            // Timetable-session attendance
            sessionAttendance: {
                source: "session_student_attendance",
                ...sessionSummary,
            },

            assessments: {
                finalExams: visibleFinalExams.length,
                tests: visibleTests.length,
                finalGrades: finalGrades.length,
                testGrades: testGrades.length,
            },

            promotion: {
                ...promotionSummary,
                successRate: promotionSuccessRate,
            },

            generatedAt: new Date().toISOString(),
        })
    } catch (error) {
        return errorResponse(error)
    }
}