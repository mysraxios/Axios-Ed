import { NextResponse } from "next/server"
import { and, eq, inArray, sql } from "drizzle-orm"

import { getSchoolDB } from "@/db"
import { dailyAttendance, notifications, studentEnrollments } from "@/db/schema"
import { requireApiPermission, ApiAuthorizationError } from "@/auth/api-authorization"
import { getStaffScope, canRecordDailyClass } from "@/lib/role-scope"
import { findAcademicYearForDate, loadDailyRegister } from "@/lib/attendance/daily"
import { ATTENDANCE_STATUSES, isDateParam, todayDate } from "@/lib/attendance/types"
import { getStudentFullName } from "@/lib/student-name"

const MAX_RECORDS = 400
const MAX_NOTE_LENGTH = 500

function errorResponse(error: unknown) {
    if (error instanceof ApiAuthorizationError) {
        return NextResponse.json({ error: error.message }, { status: error.status })
    }
    console.error("daily-attendance error", error instanceof Error ? error.message : "unknown")
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
}

/**
 * GET /api/daily-attendance?date=YYYY-MM-DD&classId=...
 * Staff only. Returns the school-day register (not subject or session attendance).
 */
export async function GET(request: Request) {
    try {
        const session = await requireApiPermission(request, "attendance.read")
        const role = session.user.schoolRole

        if (role === "parent" || role === "student") {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        const url = new URL(request.url)
        const date = url.searchParams.get("date") ?? todayDate()
        if (!isDateParam(date)) {
            return NextResponse.json({ error: "Invalid date" }, { status: 400 })
        }

        const db = await getSchoolDB()
        const result = await loadDailyRegister(
            db,
            (yearId) => getStaffScope(db, { id: session.user.id, schoolRole: role }, yearId),
            { date, classId: url.searchParams.get("classId") },
        )

        return NextResponse.json({ data: result })
    } catch (error) {
        return errorResponse(error)
    }
}

/**
 * POST /api/daily-attendance
 * Body: { date, classId, records: [{ enrollmentId, status, note? }] }
 * Idempotent upsert of the school-day register for one class and one date.
 * Allowed: principal/deputy (any class) and the class head (own class).
 */
export async function POST(request: Request) {
    try {
        const session = await requireApiPermission(request, "attendance.create")
        const role = session.user.schoolRole

        let body: unknown
        try {
            body = await request.json()
        } catch {
            return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
        }

        const { date, classId, records } = (body ?? {}) as {
            date?: unknown
            classId?: unknown
            records?: unknown
        }

        if (!isDateParam(date)) {
            return NextResponse.json({ error: "Invalid date" }, { status: 400 })
        }
        if (date > todayDate()) {
            return NextResponse.json({ error: "Attendance cannot be recorded for a future date" }, { status: 400 })
        }
        if (typeof classId !== "string" || !classId) {
            return NextResponse.json({ error: "classId is required" }, { status: 400 })
        }
        if (!Array.isArray(records) || records.length === 0 || records.length > MAX_RECORDS) {
            return NextResponse.json({ error: `records must contain 1 to ${MAX_RECORDS} items` }, { status: 400 })
        }

        const parsed: { enrollmentId: string; status: string; note: string | null }[] = []
        const seen = new Set<string>()
        for (const item of records as Record<string, unknown>[]) {
            const enrollmentId = item?.enrollmentId
            const status = item?.status
            const note = item?.note
            if (typeof enrollmentId !== "string" || !enrollmentId || seen.has(enrollmentId)) {
                return NextResponse.json({ error: "Invalid or duplicate enrollmentId" }, { status: 400 })
            }
            if (typeof status !== "string" || !(ATTENDANCE_STATUSES as readonly string[]).includes(status)) {
                return NextResponse.json({ error: "Invalid attendance status" }, { status: 400 })
            }
            if (note !== undefined && note !== null && (typeof note !== "string" || note.length > MAX_NOTE_LENGTH)) {
                return NextResponse.json({ error: "Invalid note" }, { status: 400 })
            }
            seen.add(enrollmentId)
            parsed.push({
                enrollmentId,
                status,
                note: typeof note === "string" && note.trim() ? note.trim() : null,
            })
        }

        const db = await getSchoolDB()
        const year = await findAcademicYearForDate(db, date)
        if (!year) {
            return NextResponse.json({ error: "No academic year covers this date" }, { status: 400 })
        }

        const scope = await getStaffScope(db, { id: session.user.id, schoolRole: role }, year.id)
        if (!canRecordDailyClass(scope, classId)) {
            return NextResponse.json({ error: "You are not allowed to record this class's daily attendance" }, { status: 403 })
        }

        // Every enrollment must belong to this class in the academic year of the date.
        const enrollments = await db
            .select({ id: studentEnrollments.id })
            .from(studentEnrollments)
            .where(
                inArray(
                    studentEnrollments.id,
                    parsed.map((item) => item.enrollmentId),
                ),
            )
        const valid = await db.query.studentEnrollments.findMany({
            where: eq(studentEnrollments.classId, classId),
        })
        const validIds = new Set(valid.filter((row) => row.academicYearId === year.id).map((row) => row.id))
        if (enrollments.length !== parsed.length || parsed.some((item) => !validIds.has(item.enrollmentId))) {
            return NextResponse.json({ error: "One or more students do not belong to this class" }, { status: 400 })
        }

        const now = new Date().toISOString()

        // Previous statuses, so parents are told only when a status actually changes to absent/late.
        const previousRows = await db
            .select({
                enrollmentId: dailyAttendance.studentEnrollmentId,
                status: dailyAttendance.status,
            })
            .from(dailyAttendance)
            .where(
                and(
                    eq(dailyAttendance.date, date),
                    inArray(
                        dailyAttendance.studentEnrollmentId,
                        parsed.map((item) => item.enrollmentId),
                    ),
                ),
            )
        const previousStatus = new Map(previousRows.map((row) => [row.enrollmentId, row.status]))

        // A single INSERT ... ON CONFLICT statement is atomic: the whole class is saved or nothing is.
        await db
            .insert(dailyAttendance)
            .values(
                parsed.map((item) => ({
                    id: globalThis.crypto.randomUUID(),
                    studentEnrollmentId: item.enrollmentId,
                    date,
                    status: item.status,
                    note: item.note,
                    recordedBy: session.user.id,
                    recordedAt: now,
                })),
            )
            .onConflictDoUpdate({
                target: [dailyAttendance.studentEnrollmentId, dailyAttendance.date],
                set: {
                    status: sql`excluded.status`,
                    note: sql`excluded.note`,
                    updatedBy: session.user.id,
                    updatedAt: now,
                },
            })

        // Best-effort parent notifications: a failure here never undoes the saved register.
        try {
            const toNotify = parsed.filter(
                (item) =>
                    (item.status === "absent" || item.status === "late") &&
                    previousStatus.get(item.enrollmentId) !== item.status,
            )

            if (toNotify.length > 0) {
                const statusByEnrollment = new Map(toNotify.map((item) => [item.enrollmentId, item.status]))
                const enrollmentsToNotify = await db.query.studentEnrollments.findMany({
                    where: inArray(
                        studentEnrollments.id,
                        toNotify.map((item) => item.enrollmentId),
                    ),
                    with: {
                        student: {
                            with: { parentStudents: { with: { parent: true } } },
                        },
                    },
                })

                const messages = enrollmentsToNotify.flatMap((enrollment) => {
                    const status = statusByEnrollment.get(enrollment.id)
                    if (!enrollment.student || !status) return []
                    const studentName = getStudentFullName(enrollment.student)

                    return enrollment.student.parentStudents
                        .map((link) => link.parent?.userId)
                        .filter((userId): userId is string => Boolean(userId))
                        .map((userId) => ({
                            id: globalThis.crypto.randomUUID(),
                            recipientUserId: userId,
                            title: status === "absent" ? "Daily attendance: absent" : "Daily attendance: late",
                            message: `${studentName} was marked ${status} on ${date}.`,
                            type: "attendance",
                            isRead: false,
                            createdAt: now,
                        }))
                })

                if (messages.length > 0) {
                    await db.insert(notifications).values(messages)
                }
            }
        } catch (notifyError) {
            console.error(
                "daily-attendance notification error",
                notifyError instanceof Error ? notifyError.message : "unknown",
            )
        }

        return NextResponse.json({ success: true, saved: parsed.length })
    } catch (error) {
        return errorResponse(error)
    }
}
