import { eq, and } from "drizzle-orm"

import type { SchoolDB } from "@/db"
import { attendance, schoolClases, subjects } from "@/db/schema"
import { getStudentFullName } from "@/lib/student-name"
import { canSeeAssessment, canSeeClass, type StaffScope } from "@/lib/role-scope"
import { countStatuses, type StatusCounts } from "./types"

/**
 * SUBJECT attendance: one record per student, per subject, per date (table `attendance`),
 * entered by the subject teacher. It is a class-attendance register (not the school-day register)
 * and never reads class sessions or the daily register.
 */
export type SubjectAttendanceRecord = {
    id: string
    date: string
    status: string
    note: string | null
    studentName: string
    classId: string
    className: string
    subjectId: string
    subjectName: string
}

export type SubjectAttendanceResult = {
    date: string
    classId: string | null
    records: SubjectAttendanceRecord[]
    counts: StatusCounts
    classes: { id: string; name: string }[]
}

export async function loadSubjectAttendance(
    db: SchoolDB,
    scope: StaffScope,
    filters: { date: string; classId?: string | null },
): Promise<SubjectAttendanceResult> {
    const [classRows, subjectRows] = await Promise.all([
        db.select().from(schoolClases),
        db.select().from(subjects),
    ])

    const visibleClasses = classRows
        .filter((row) => canSeeClass(scope, row.id))
        .sort((a, b) => a.name.localeCompare(b.name))

    const classId =
        filters.classId && visibleClasses.some((row) => row.id === filters.classId)
            ? filters.classId
            : null

    const subjectNames = new Map(subjectRows.map((row) => [row.id, row.name]))

    const rows = await db.query.attendance.findMany({
        where: and(eq(attendance.date, filters.date)),
        with: {
            studentEnrollment: {
                with: { student: true, class: true },
            },
        },
    })

    const records: SubjectAttendanceRecord[] = []

    for (const row of rows) {
        const enrollment = row.studentEnrollment
        if (!enrollment) continue
        if (classId && enrollment.classId !== classId) continue
        if (!canSeeAssessment(scope, { classId: enrollment.classId, subjectId: row.subjectId })) continue

        records.push({
            id: row.id,
            date: row.date,
            status: row.status,
            note: row.note,
            studentName: enrollment.student ? getStudentFullName(enrollment.student) : "—",
            classId: enrollment.classId,
            className: enrollment.class?.name ?? "—",
            subjectId: row.subjectId,
            subjectName: subjectNames.get(row.subjectId) ?? "—",
        })
    }

    records.sort(
        (a, b) =>
            a.className.localeCompare(b.className) ||
            a.studentName.localeCompare(b.studentName) ||
            a.subjectName.localeCompare(b.subjectName),
    )

    return {
        date: filters.date,
        classId,
        records,
        counts: countStatuses(records.map((record) => record.status)),
        classes: visibleClasses.map((row) => ({ id: row.id, name: row.name })),
    }
}
