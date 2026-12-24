import { getTimetableLocalParts } from "@/lib/timetable/access"

/**
 * Shared vocabulary for the two attendance concepts. Keep the two concepts apart:
 *
 *  - DAILY attendance   -> table `attendance`: one record per student, per subject, per date,
 *                          entered by the subject teacher (lib/attendance/daily.ts).
 *  - SESSION attendance -> table `session_student_attendance`: one record per student, per
 *                          scheduled class session (timetable period) (lib/attendance/sessions.ts).
 *
 * Neither module reads the other's table.
 */
export const ATTENDANCE_STATUSES = ["present", "absent", "late", "excused"] as const

export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number]

export type StatusCounts = Record<AttendanceStatus, number> & { total: number }

export function emptyCounts(): StatusCounts {
    return { present: 0, absent: 0, late: 0, excused: 0, total: 0 }
}

export function addStatus(counts: StatusCounts, status: string): void {
    counts.total += 1
    if ((ATTENDANCE_STATUSES as readonly string[]).includes(status)) {
        counts[status as AttendanceStatus] += 1
    }
}

export function countStatuses(statuses: Iterable<string>): StatusCounts {
    const counts = emptyCounts()
    for (const status of statuses) addStatus(counts, status)
    return counts
}

export function isDateParam(value: unknown): value is string {
    return (
        typeof value === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(value) &&
        !Number.isNaN(Date.parse(`${value}T12:00:00Z`))
    )
}

export function todayDate(): string {
    return getTimetableLocalParts().date
}

export function shiftDate(date: string, days: number): string {
    const value = new Date(`${date}T12:00:00Z`)
    value.setUTCDate(value.getUTCDate() + days)
    return value.toISOString().slice(0, 10)
}
