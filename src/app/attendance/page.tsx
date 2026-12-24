import Link from "next/link"
import { redirect } from "next/navigation"

import { requirePermission } from "@/auth/session"
import type { Role } from "@/auth/permissions"
import { getSchoolDB } from "@/db"
import { getLocale } from "@/lib/i18n/server"
import { getRoleHomeRoute } from "@/lib/role-routing"
import { getStaffScope } from "@/lib/role-scope"
import { loadDailyRegister } from "@/lib/attendance/daily"
import { loadSubjectAttendance } from "@/lib/attendance/subject"
import { loadSessionAttendance } from "@/lib/attendance/sessions"
import { isSessionAttendanceAvailable } from "@/lib/attendance/access"
import { attendanceLabels } from "@/lib/attendance/labels"
import { todayDate } from "@/lib/attendance/types"
import { PageHeader } from "@/components/attendance/AttendanceUi"

export default async function AttendanceHubPage() {
    const accessSession = await requirePermission("attendance.read")

    // SECURITY SA-14: parents and students use their own portal.
    if (
        accessSession.user.schoolRole === "parent" ||
        accessSession.user.schoolRole === "student"
    ) {
        redirect(getRoleHomeRoute(accessSession.user.schoolRole))
    }

    const role = accessSession.user.schoolRole as Role
    const locale = await getLocale()
    const labels = attendanceLabels(locale)
    const db = await getSchoolDB()
    const today = todayDate()

    const daily = await loadDailyRegister(
        db,
        (yearId) => getStaffScope(db, accessSession.user, yearId),
        { date: today },
    )

    const scope = await getStaffScope(db, accessSession.user)
    const subject = await loadSubjectAttendance(db, scope, { date: today })

    const sessionsEnabled = await isSessionAttendanceAvailable(accessSession.user.id, role)
    const sessions = sessionsEnabled
        ? await loadSessionAttendance(db, { id: accessSession.user.id, role }, { date: today })
        : null

    const card =
        "block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow dark:border-slate-800 dark:bg-slate-900"

    return (
        <main className="min-h-dvh bg-slate-50 px-3 py-4 text-slate-900 sm:px-6 sm:py-6 lg:px-8 dark:bg-slate-950 dark:text-slate-100">
            <div className="mx-auto w-full max-w-5xl">
                <PageHeader title={labels.hubTitle} subtitle={labels.hubSubtitle} />

                <section className="mt-4 grid gap-4 sm:grid-cols-2">
                    <Link href="/attendance/daily" className={card}>
                        <h2 className="text-lg font-bold">{labels.dailyTitle}</h2>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{labels.dailySubtitle}</p>
                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{labels.dailyHow}</p>
                        <p className="mt-4 text-sm">
                            <span className="font-semibold">{labels.todayLabel}:</span>{" "}
                            {labels.present} {daily.counts.present} · {labels.absent} {daily.counts.absent} · {labels.late} {daily.counts.late} · {labels.notRecorded} {daily.notRecorded}
                        </p>
                        <p className="mt-3 text-sm font-semibold text-blue-600">{labels.open}</p>
                    </Link>

                    <Link href="/attendance/sessions" className={card}>
                        <h2 className="text-lg font-bold">{labels.sessionsTitle}</h2>
                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{labels.sessionsSubtitle}</p>
                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{labels.sessionsHow}</p>
                        <p className="mt-4 text-sm">
                            <span className="font-semibold">{labels.todayLabel}:</span>{" "}
                            {sessions
                                ? `${labels.sourceTimetable} ${sessions.sessions.length} (${labels.present} ${sessions.totals.present}, ${labels.absent} ${sessions.totals.absent}) · `
                                : ""}
                            {labels.sourceSubject} {subject.counts.total} ({labels.present} {subject.counts.present}, {labels.absent} {subject.counts.absent})
                        </p>
                        <p className="mt-3 text-sm font-semibold text-blue-600">{labels.open}</p>
                    </Link>
                </section>
            </div>
        </main>
    )
}
