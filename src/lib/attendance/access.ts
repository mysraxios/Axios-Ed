import { hasPermission, type Role } from "@/auth/permissions"
import { assertTimetableEnabled } from "@/lib/timetable/access"

/** Session attendance needs both the permission and the school's timetable feature flag. */
export async function isSessionAttendanceAvailable(userId: string, role: Role): Promise<boolean> {
    if (!hasPermission(role, "timetable.read")) return false

    try {
        await assertTimetableEnabled(userId)
        return true
    } catch {
        return false
    }
}
