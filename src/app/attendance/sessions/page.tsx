import Link from "next/link"
import { redirect } from "next/navigation"
import type { ReactNode } from "react"

import { requirePermission } from "@/auth/session"
import type { Role } from "@/auth/permissions"
import { getSchoolDB } from "@/db"
import { getLocale } from "@/lib/i18n/server"
import { getRoleHomeRoute } from "@/lib/role-routing"
import { getStaffScope } from "@/lib/role-scope"
import { loadSessionAttendance } from "@/lib/attendance/sessions"
import { loadSubjectAttendance } from "@/lib/attendance/subject"
import { isSessionAttendanceAvailable } from "@/lib/attendance/access"
import { attendanceLabels } from "@/lib/attendance/labels"
import { isDateParam, shiftDate, todayDate } from "@/lib/attendance/types"
import {
    AttendanceTabs,
    CountCards,
    DateClassFilter,
    PageHeader,
    SourceSwitch,
    StatusBadge,
    tdClass,
    thClass,
} from "@/components/attendance/AttendanceUi"

/**
 * CLASS attendance (attendance taken inside class periods). Two sources, shown separately:
 *  - timetable sessions (session_student_attendance)
 *  - subject records    (attendance)
 * Neither is part of the daily school-day register (/attendance/daily).
 */
export default async function ClassAttendancePage({
    searchParams,
}: {
    searchParams: Promise<{ date?: string; classId?: string; source?: string }>
}) {
    const accessSession = await requirePermission("attendance.read")

    // SECURITY SA-14: parents and students use their own portal.
    if (
        accessSession.user.schoolRole === "parent" ||
        accessSession.user.schoolRole === "student"
    ) {
        redirect(getRoleHomeRoute(accessSession.user.schoolRole))
    }

    const role = accessSession.user.schoolRole as Role
    const labels = attendanceLabels(await getLocale())
    const params = await searchParams
    const date = isDateParam(params.date) ? params.date : todayDate()
    const db = await getSchoolDB()

    const timetableEnabled = await isSessionAttendanceAvailable(accessSession.user.id, role)
    const source: "timetable" | "subject" =
        params.source === "subject" || !timetableEnabled ? "subject" : "timetable"

    const buildQuery = (day: string, classId: string | null) =>
        `/attendance/sessions?source=${source}&date=${day}${classId ? `&classId=${classId}` : ""}`

    const shell = (children: ReactNode) => (
        <main className="min-h-dvh bg-slate-50 px-3 py-4 text-slate-900 sm:px-6 sm:py-6 lg:px-8 dark:bg-slate-950 dark:text-slate-100">
            <div className="mx-auto w-full max-w-7xl">
                <AttendanceTabs active="class" labels={labels} />
                <PageHeader
                    title={labels.sessionsTitle}
                    subtitle={source === "timetable" ? labels.sessionsSubtitle : labels.subjectSubtitle}
                    note={source === "timetable" ? labels.sessionNote : labels.subjectNote}
                />
                <SourceSwitch
                    active={source}
                    labels={labels}
                    timetableEnabled={timetableEnabled}
                    suffix={`&date=${date}`}
                />
                {children}
            </div>
        </main>
    )

    if (source === "subject") {
        // SECURITY SA-15: same per-role scope as the API.
        const scope = await getStaffScope(db, accessSession.user)
        const result = await loadSubjectAttendance(db, scope, { date, classId: params.classId })

        return shell(
            <>
                <DateClassFilter
                    action="/attendance/sessions"
                    date={date}
                    classId={result.classId}
                    classes={result.classes}
                    labels={labels}
                    previousHref={buildQuery(shiftDate(date, -1), result.classId)}
                    nextHref={buildQuery(shiftDate(date, 1), result.classId)}
                    hidden={{ source: "subject" }}
                />

                <CountCards counts={result.counts} labels={labels} />

                <section className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    {result.records.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[720px] border-collapse text-sm">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
                                        <th className={thClass}>{labels.student}</th>
                                        <th className={thClass}>{labels.class}</th>
                                        <th className={thClass}>{labels.subject}</th>
                                        <th className={thClass}>{labels.status}</th>
                                        <th className={thClass}>{labels.note}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {result.records.map((record) => (
                                        <tr key={record.id} className="border-b border-slate-100 last:border-b-0 hover:bg-blue-50/50 dark:border-slate-800 dark:hover:bg-slate-800/50">
                                            <td className={`${tdClass} font-semibold`}>{record.studentName}</td>
                                            <td className={tdClass}>{record.className}</td>
                                            <td className={tdClass}>{record.subjectName}</td>
                                            <td className={tdClass}>
                                                <StatusBadge status={record.status} labels={labels} />
                                            </td>
                                            <td className={`${tdClass} text-slate-500 dark:text-slate-400`}>{record.note ?? "—"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="px-6 py-10 text-center text-sm text-slate-500 dark:text-slate-400">{labels.noSubject}</p>
                    )}
                </section>
            </>,
        )
    }

    // Visibility per session reuses the timetable module's own rule (canAccessTimetableClass).
    const result = await loadSessionAttendance(
        db,
        { id: accessSession.user.id, role },
        { date, classId: params.classId },
    )

    return shell(
        <>
            <DateClassFilter
                action="/attendance/sessions"
                date={date}
                classId={result.classId}
                classes={result.classes}
                labels={labels}
                previousHref={buildQuery(shiftDate(date, -1), result.classId)}
                nextHref={buildQuery(shiftDate(date, 1), result.classId)}
                hidden={{ source: "timetable" }}
            />

            <CountCards counts={result.totals} labels={labels} />

            <section className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                {result.sessions.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[860px] border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
                                    <th className={thClass}>{labels.time}</th>
                                    <th className={thClass}>{labels.class}</th>
                                    <th className={thClass}>{labels.subject}</th>
                                    <th className={thClass}>{labels.teacher}</th>
                                    <th className={thClass}>{labels.sessionStatus}</th>
                                    <th className={thClass}>{labels.recorded}</th>
                                    <th className={thClass}>{labels.present}</th>
                                    <th className={thClass}>{labels.absent}</th>
                                    <th className={thClass}>{labels.late}</th>
                                    <th className={thClass}>{labels.excused}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {result.sessions.map((item) => (
                                    <tr key={item.id} className="border-b border-slate-100 last:border-b-0 hover:bg-blue-50/50 dark:border-slate-800 dark:hover:bg-slate-800/50">
                                        <td className={`${tdClass} whitespace-nowrap font-medium`}>{item.startTime}–{item.endTime}</td>
                                        <td className={tdClass}>{item.className}</td>
                                        <td className={tdClass}>{item.subjectName}</td>
                                        <td className={tdClass}>{item.teacherName}</td>
                                        <td className={tdClass}><StatusBadge status={item.status} labels={labels} /></td>
                                        <td className={`${tdClass} whitespace-nowrap`}>{item.recorded.total}/{item.expectedStudents}</td>
                                        <td className={tdClass}>{item.recorded.present}</td>
                                        <td className={tdClass}>{item.recorded.absent}</td>
                                        <td className={tdClass}>{item.recorded.late}</td>
                                        <td className={tdClass}>{item.recorded.excused}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="px-6 py-10 text-center text-sm text-slate-500 dark:text-slate-400">{labels.noSessions}</p>
                )}
            </section>

            <p className="mt-4 text-sm">
                <Link href="/timetable" className="font-semibold text-blue-600 hover:underline">{labels.openTimetable}</Link>
            </p>
        </>,
    )
}
