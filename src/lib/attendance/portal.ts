import { eq } from "drizzle-orm"

import type { SchoolDB } from "@/db"
import { attendance, dailyAttendance } from "@/db/schema"
import { countStatuses, type StatusCounts } from "./types"

/**
 * Per-student attendance for the parent and student portals. The two registers are returned
 * separately and are never added together:
 *  - daily: the school-day register (daily_attendance)
 *  - classBySubject: class attendance recorded by subject teachers (attendance)
 *
 * The caller must already have verified that the enrollment belongs to the signed-in student
 * or to one of the signed-in parent's linked students.
 */
export async function loadPortalAttendance(
    db: SchoolDB,
    enrollmentId: string,
): Promise<{ daily: StatusCounts; classBySubject: StatusCounts }> {
    const [dailyRows, subjectRows] = await Promise.all([
        db
            .select({ status: dailyAttendance.status })
            .from(dailyAttendance)
            .where(eq(dailyAttendance.studentEnrollmentId, enrollmentId)),
        db
            .select({ status: attendance.status })
            .from(attendance)
            .where(eq(attendance.studentEnrollmentId, enrollmentId)),
    ])

    return {
        daily: countStatuses(dailyRows.map((row) => row.status)),
        classBySubject: countStatuses(subjectRows.map((row) => row.status)),
    }
}
