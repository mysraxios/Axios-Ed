import { and, eq, gte, inArray, lte } from "drizzle-orm"

import type { SchoolDB } from "@/db"
import { academicYears, dailyAttendance, schoolClases, studentEnrollments } from "@/db/schema"
import { getStudentFullName } from "@/lib/student-name"
import { canRecordDailyClass, canSeeDailyClass, type StaffScope } from "@/lib/role-scope"
import { addStatus, emptyCounts, type StatusCounts } from "./types"

/**
 * DAILY attendance: the school-day register (table `daily_attendance`).
 * One record per student enrollment per date. It is independent from subject attendance
 * (`attendance`) and session attendance (`session_student_attendance`): this module reads
 * neither of them.
 */
export type DailyRegisterRow = {
    enrollmentId: string
    studentId: string
    studentName: string
    classId: string
    className: string
    status: string | null
    note: string | null
    recordedAt: string | null
}

export type DailyClassSummary = {
    classId: string
    className: string
    enrolled: number
    counts: StatusCounts
    notRecorded: number
    canRecord: boolean
}

export type DailyRegisterResult = {
    date: string
    academicYearId: string | null
    classId: string | null
    rows: DailyRegisterRow[]
    counts: StatusCounts
    notRecorded: number
    classSummaries: DailyClassSummary[]
    classes: { id: string; name: string }[]
}

/** The academic year that contains the date, otherwise the active year. */
export async function findAcademicYearForDate(db: SchoolDB, date: string) {
    const years = await db.select().from(academicYears)
    const containing = years.find((year) => year.startDate <= date && date <= year.endDate)
    return containing ?? years.find((year) => year.isActive) ?? null
}

export async function loadDailyRegister(
    db: SchoolDB,
    getScope: (academicYearId: string | undefined) => Promise<StaffScope>,
    filters: { date: string; classId?: string | null },
): Promise<DailyRegisterResult> {
    const year = await findAcademicYearForDate(db, filters.date)
    const scope = await getScope(year?.id)

    const empty: DailyRegisterResult = {
        date: filters.date,
        academicYearId: year?.id ?? null,
        classId: null,
        rows: [],
        counts: emptyCounts(),
        notRecorded: 0,
        classSummaries: [],
        classes: [],
    }
    if (!year) return empty

    const [classRows, enrollments] = await Promise.all([
        db.select().from(schoolClases),
        db.query.studentEnrollments.findMany({
            where: eq(studentEnrollments.academicYearId, year.id),
            with: { student: true },
        }),
    ])

    const visibleClasses = classRows
        .filter((row) => canSeeDailyClass(scope, row.id))
        .sort((a, b) => a.name.localeCompare(b.name))
    const visibleIds = new Set(visibleClasses.map((row) => row.id))
    const classNames = new Map(visibleClasses.map((row) => [row.id, row.name]))

    const classId =
        filters.classId && visibleIds.has(filters.classId) ? filters.classId : null

    const visibleEnrollments = enrollments.filter((row) => visibleIds.has(row.classId))
    const enrollmentIds = visibleEnrollments.map((row) => row.id)

    const records = enrollmentIds.length
        ? await db
            .select()
            .from(dailyAttendance)
            .where(
                and(
                    eq(dailyAttendance.date, filters.date),
                    inArray(dailyAttendance.studentEnrollmentId, enrollmentIds),
                ),
            )
        : []
    const recordByEnrollment = new Map(records.map((row) => [row.studentEnrollmentId, row]))

    const allRows: DailyRegisterRow[] = visibleEnrollments.map((row) => {
        const record = recordByEnrollment.get(row.id)
        return {
            enrollmentId: row.id,
            studentId: row.studentId,
            studentName: row.student ? getStudentFullName(row.student) : "—",
            classId: row.classId,
            className: classNames.get(row.classId) ?? "—",
            status: record?.status ?? null,
            note: record?.note ?? null,
            recordedAt: record?.recordedAt ?? null,
        }
    })

    allRows.sort(
        (a, b) =>
            a.className.localeCompare(b.className) || a.studentName.localeCompare(b.studentName),
    )

    const classSummaries: DailyClassSummary[] = visibleClasses.map((cls) => {
        const classRowsForClass = allRows.filter((row) => row.classId === cls.id)
        const counts = emptyCounts()
        for (const row of classRowsForClass) if (row.status) addStatus(counts, row.status)
        return {
            classId: cls.id,
            className: cls.name,
            enrolled: classRowsForClass.length,
            counts,
            notRecorded: classRowsForClass.length - counts.total,
            canRecord: canRecordDailyClass(scope, cls.id),
        }
    })

    const rows = classId ? allRows.filter((row) => row.classId === classId) : allRows
    const counts = emptyCounts()
    for (const row of rows) if (row.status) addStatus(counts, row.status)

    return {
        date: filters.date,
        academicYearId: year.id,
        classId,
        rows,
        counts,
        notRecorded: rows.length - counts.total,
        classSummaries,
        classes: visibleClasses.map((row) => ({ id: row.id, name: row.name })),
    }
}

export type DailyRecordLite = { enrollmentId: string; date: string; status: string }

/** Raw daily records for enrollments in a date range. Used by dashboards, charts and portals. */
export async function loadDailyRecords(
    db: SchoolDB,
    filters: { enrollmentIds?: string[]; from?: string; to?: string },
): Promise<DailyRecordLite[]> {
    if (filters.enrollmentIds && filters.enrollmentIds.length === 0) return []

    const conditions = []
    if (filters.enrollmentIds) conditions.push(inArray(dailyAttendance.studentEnrollmentId, filters.enrollmentIds))
    if (filters.from) conditions.push(gte(dailyAttendance.date, filters.from))
    if (filters.to) conditions.push(lte(dailyAttendance.date, filters.to))

    const rows = await db
        .select({
            enrollmentId: dailyAttendance.studentEnrollmentId,
            date: dailyAttendance.date,
            status: dailyAttendance.status,
        })
        .from(dailyAttendance)
        .where(conditions.length ? and(...conditions) : undefined)

    return rows
}
