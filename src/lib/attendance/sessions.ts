import { eq, inArray } from "drizzle-orm"

import type { SchoolDB } from "@/db"
import { centralDb } from "@/db/central"
import { user as centralUser } from "@/db/centeral-schema"
import {
    classSessions,
    schoolClases,
    sessionStudentAttendance,
    studentEnrollments,
    subjects,
} from "@/db/schema"
import type { Role } from "@/auth/permissions"
import { canAccessTimetableClass } from "@/lib/timetable/access"
import { countStatuses, emptyCounts, type StatusCounts } from "./types"

/**
 * SESSION attendance: one record per student, per scheduled class session
 * (table `session_student_attendance`, parent table `class_sessions`).
 * This module never reads the daily `attendance` table.
 */
export type SessionAttendanceRow = {
    id: string
    startTime: string
    endTime: string
    status: string
    cancellationReason: string | null
    classId: string
    className: string
    subjectName: string
    teacherName: string
    expectedStudents: number
    recorded: StatusCounts
}

export type SessionAttendanceResult = {
    date: string
    classId: string | null
    sessions: SessionAttendanceRow[]
    totals: StatusCounts
    classes: { id: string; name: string }[]
}

export async function loadSessionAttendance(
    db: SchoolDB,
    user: { id: string; role: Role },
    filters: { date: string; classId?: string | null },
): Promise<SessionAttendanceResult> {
    const sessionRows = await db
        .select()
        .from(classSessions)
        .where(eq(classSessions.sessionDate, filters.date))

    const checks = await Promise.all(
        sessionRows.map(async (row) => ({
            row,
            allowed: await canAccessTimetableClass(user, row.classId, row.academicYearId, row.subjectId),
        })),
    )
    const allowedSessions = checks.filter((item) => item.allowed).map((item) => item.row)
    allowedSessions.sort((a, b) => a.startTime.localeCompare(b.startTime))

    // The class filter list is built from the sessions this user can see on the chosen date.
    const allowedClassIds = new Set(allowedSessions.map((row) => row.classId))
    const classId =
        filters.classId && allowedClassIds.has(filters.classId) ? filters.classId : null
    const visible = classId
        ? allowedSessions.filter((row) => row.classId === classId)
        : allowedSessions

    const sessionIds = visible.map((row) => row.id)
    const classIds = [...new Set(visible.map((row) => row.classId))]
    const teacherIds = [...new Set(visible.map((row) => row.actualTeacherId))]

    const [classRows, subjectRows, attendanceRows, enrollmentRows, teacherRows] = await Promise.all([
        db.select().from(schoolClases),
        db.select().from(subjects),
        sessionIds.length
            ? db.select().from(sessionStudentAttendance).where(inArray(sessionStudentAttendance.sessionId, sessionIds))
            : Promise.resolve([]),
        classIds.length
            ? db
                .select({ classId: studentEnrollments.classId, academicYearId: studentEnrollments.academicYearId })
                .from(studentEnrollments)
                .where(inArray(studentEnrollments.classId, classIds))
            : Promise.resolve([]),
        teacherIds.length
            ? centralDb
                .select({ id: centralUser.id, name: centralUser.name })
                .from(centralUser)
                .where(inArray(centralUser.id, teacherIds))
            : Promise.resolve([]),
    ])

    const classNames = new Map(classRows.map((row) => [row.id, row.name]))
    const subjectNames = new Map(subjectRows.map((row) => [row.id, row.name]))
    const teacherNames = new Map(teacherRows.map((row) => [row.id, row.name]))

    const statusesBySession = new Map<string, string[]>()
    for (const row of attendanceRows) {
        const list = statusesBySession.get(row.sessionId) ?? []
        list.push(row.status)
        statusesBySession.set(row.sessionId, list)
    }

    const expectedByClassYear = new Map<string, number>()
    for (const row of enrollmentRows) {
        const key = `${row.classId}:${row.academicYearId}`
        expectedByClassYear.set(key, (expectedByClassYear.get(key) ?? 0) + 1)
    }

    const sessions: SessionAttendanceRow[] = visible.map((row) => ({
        id: row.id,
        startTime: row.startTime,
        endTime: row.endTime,
        status: row.status,
        cancellationReason: row.cancellationReason,
        classId: row.classId,
        className: classNames.get(row.classId) ?? "—",
        subjectName: subjectNames.get(row.subjectId) ?? "—",
        teacherName: teacherNames.get(row.actualTeacherId) ?? "—",
        expectedStudents: expectedByClassYear.get(`${row.classId}:${row.academicYearId}`) ?? 0,
        recorded: countStatuses(statusesBySession.get(row.id) ?? []),
    }))

    const totals = emptyCounts()
    for (const session of sessions) {
        totals.total += session.recorded.total
        totals.present += session.recorded.present
        totals.absent += session.recorded.absent
        totals.late += session.recorded.late
        totals.excused += session.recorded.excused
    }

    const classes = classRows
        .filter((row) => allowedClassIds.has(row.id))
        .map((row) => ({ id: row.id, name: row.name }))
        .sort((a, b) => a.name.localeCompare(b.name))

    return {
        date: filters.date,
        classId,
        sessions,
        totals,
        classes,
    }
}
