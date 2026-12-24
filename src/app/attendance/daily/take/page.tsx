import { redirect } from "next/navigation"

import { requirePermission } from "@/auth/session"
import { getSchoolDB } from "@/db"
import { getLocale } from "@/lib/i18n/server"
import { getRoleHomeRoute } from "@/lib/role-routing"
import { canRecordDailyClass, getStaffScope } from "@/lib/role-scope"
import { findAcademicYearForDate, loadDailyRegister } from "@/lib/attendance/daily"
import { attendanceLabels } from "@/lib/attendance/labels"
import { isDateParam, todayDate } from "@/lib/attendance/types"
import { AttendanceTabs, PageHeader } from "@/components/attendance/AttendanceUi"
import DailyAttendanceForm from "@/components/attendance/DailyAttendanceForm"

export default async function TakeDailyAttendancePage({
    searchParams,
}: {
    searchParams: Promise<{ date?: string; classId?: string }>
}) {
    const accessSession = await requirePermission("attendance.create")

    if (
        accessSession.user.schoolRole === "parent" ||
        accessSession.user.schoolRole === "student"
    ) {
        redirect(getRoleHomeRoute(accessSession.user.schoolRole))
    }

    const params = await searchParams
    const date = isDateParam(params.date) && params.date <= todayDate() ? params.date : todayDate()
    const labels = attendanceLabels(await getLocale())
    const db = await getSchoolDB()

    // Resolve the academic year of the date, then the caller's scope for that year.
    const year = await findAcademicYearForDate(db, date)
    const scope = await getStaffScope(db, accessSession.user, year?.id)
    const canRecord = params.classId ? canRecordDailyClass(scope, params.classId) : false

    const result = await loadDailyRegister(db, async () => scope, {
        date,
        classId: params.classId,
    })

    const backHref = `/attendance/daily?date=${date}${params.classId ? `&classId=${params.classId}` : ""}`

    // Only the class head (own class), deputy or principal may record; others go back to the register.
    if (!params.classId || !result.classId || !canRecord) {
        redirect(backHref)
    }

    const className = result.classes.find((item) => item.id === result.classId)?.name ?? ""

    return (
        <main className="min-h-dvh bg-slate-50 px-3 py-4 text-slate-900 sm:px-6 sm:py-6 lg:px-8 dark:bg-slate-950 dark:text-slate-100">
            <div className="mx-auto w-full max-w-5xl">
                <AttendanceTabs active="daily" labels={labels} />
                <PageHeader title={`${labels.dailyTitle} — ${className}`} subtitle={`${labels.date}: ${date}`} note={labels.dailyNote} />
                <DailyAttendanceForm
                    date={date}
                    classId={result.classId}
                    rows={result.rows.map((row) => ({
                        enrollmentId: row.enrollmentId,
                        studentName: row.studentName,
                        status: row.status,
                        note: row.note,
                    }))}
                    labels={{
                        student: labels.student,
                        status: labels.status,
                        note: labels.note,
                        present: labels.present,
                        absent: labels.absent,
                        late: labels.late,
                        excused: labels.excused,
                        notRecorded: labels.notRecorded,
                        markAllPresent: labels.markAllPresent,
                        save: labels.save,
                        saved: labels.saved,
                        saveFailed: labels.saveFailed,
                        backToRegister: labels.backToRegister,
                    }}
                    backHref={backHref}
                />
            </div>
        </main>
    )
}
