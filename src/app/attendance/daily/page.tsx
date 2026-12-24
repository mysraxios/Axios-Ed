import Link from "next/link"
import { redirect } from "next/navigation"

import { requirePermission } from "@/auth/session"
import { getSchoolDB } from "@/db"
import { getLocale } from "@/lib/i18n/server"
import { getRoleHomeRoute } from "@/lib/role-routing"
import { getStaffScope } from "@/lib/role-scope"
import { loadDailyRegister } from "@/lib/attendance/daily"
import { attendanceLabels } from "@/lib/attendance/labels"
import { isDateParam, shiftDate, todayDate } from "@/lib/attendance/types"
import {
    AttendanceTabs,
    CountCards,
    DateClassFilter,
    PageHeader,
    StatusBadge,
    tdClass,
    thClass,
} from "@/components/attendance/AttendanceUi"

export default async function DailyAttendancePage({
    searchParams,
}: {
    searchParams: Promise<{ date?: string; classId?: string }>
}) {
    const accessSession = await requirePermission("attendance.read")

    // SECURITY SA-14: parents and students use their own portal.
    if (
        accessSession.user.schoolRole === "parent" ||
        accessSession.user.schoolRole === "student"
    ) {
        redirect(getRoleHomeRoute(accessSession.user.schoolRole))
    }

    const params = await searchParams
    const date = isDateParam(params.date) ? params.date : todayDate()
    const labels = attendanceLabels(await getLocale())
    const db = await getSchoolDB()

    // SECURITY SA-15: classes are limited to the role's scope inside loadDailyRegister.
    const result = await loadDailyRegister(
        db,
        (yearId) => getStaffScope(db, accessSession.user, yearId),
        { date, classId: params.classId },
    )

    const query = (day: string) =>
        `/attendance/daily?date=${day}${result.classId ? `&classId=${result.classId}` : ""}`

    return (
        <main className="min-h-dvh bg-slate-50 px-3 py-4 text-slate-900 sm:px-6 sm:py-6 lg:px-8 dark:bg-slate-950 dark:text-slate-100">
            <div className="mx-auto w-full max-w-7xl">
                <AttendanceTabs active="daily" labels={labels} />

                <PageHeader title={labels.dailyTitle} subtitle={labels.dailySubtitle} note={labels.dailyNote} />

                <DateClassFilter
                    action="/attendance/daily"
                    date={date}
                    classId={result.classId}
                    classes={result.classes}
                    labels={labels}
                    previousHref={query(shiftDate(date, -1))}
                    nextHref={query(shiftDate(date, 1))}
                />

                <CountCards counts={result.counts} labels={labels} notRecorded={result.notRecorded} />

                {/* Per-class completion of the register */}
                <section className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[720px] border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
                                    <th className={thClass}>{labels.class}</th>
                                    <th className={thClass}>{labels.enrolled}</th>
                                    <th className={thClass}>{labels.present}</th>
                                    <th className={thClass}>{labels.absent}</th>
                                    <th className={thClass}>{labels.late}</th>
                                    <th className={thClass}>{labels.excused}</th>
                                    <th className={thClass}>{labels.notRecorded}</th>
                                    <th className={thClass} />
                                </tr>
                            </thead>
                            <tbody>
                                {result.classSummaries.map((item) => (
                                    <tr key={item.classId} className="border-b border-slate-100 last:border-b-0 dark:border-slate-800">
                                        <td className={`${tdClass} font-semibold`}>
                                            <Link href={`/attendance/daily?date=${date}&classId=${item.classId}`} className="hover:underline">
                                                {item.className}
                                            </Link>
                                        </td>
                                        <td className={tdClass}>{item.enrolled}</td>
                                        <td className={tdClass}>{item.counts.present}</td>
                                        <td className={tdClass}>{item.counts.absent}</td>
                                        <td className={tdClass}>{item.counts.late}</td>
                                        <td className={tdClass}>{item.counts.excused}</td>
                                        <td className={tdClass}>{item.notRecorded}</td>
                                        <td className={tdClass}>
                                            {item.canRecord && date <= todayDate() ? (
                                                <Link
                                                    href={`/attendance/daily/take?date=${date}&classId=${item.classId}`}
                                                    className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                                                >
                                                    {item.counts.total > 0 ? labels.editAttendance : labels.takeAttendance}
                                                </Link>
                                            ) : null}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Student rows */}
                <section className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    {result.rows.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[640px] border-collapse text-sm">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
                                        <th className={thClass}>{labels.student}</th>
                                        <th className={thClass}>{labels.class}</th>
                                        <th className={thClass}>{labels.status}</th>
                                        <th className={thClass}>{labels.note}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {result.rows.map((row) => (
                                        <tr key={row.enrollmentId} className="border-b border-slate-100 last:border-b-0 hover:bg-blue-50/50 dark:border-slate-800 dark:hover:bg-slate-800/50">
                                            <td className={`${tdClass} font-semibold`}>{row.studentName}</td>
                                            <td className={tdClass}>{row.className}</td>
                                            <td className={tdClass}>
                                                {row.status ? (
                                                    <StatusBadge status={row.status} labels={labels} />
                                                ) : (
                                                    <span className="text-slate-400">{labels.notRecorded}</span>
                                                )}
                                            </td>
                                            <td className={`${tdClass} text-slate-500 dark:text-slate-400`}>{row.note ?? "—"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="px-6 py-10 text-center text-sm text-slate-500 dark:text-slate-400">{labels.noDaily}</p>
                    )}
                </section>
            </div>
        </main>
    )
}
