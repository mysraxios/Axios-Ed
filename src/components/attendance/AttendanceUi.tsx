import Link from "next/link"

import type { StatusCounts } from "@/lib/attendance/types"
import { attendanceLabels } from "@/lib/attendance/labels"
import type { Locale } from "@/lib/i18n/translations"

type Labels = ReturnType<typeof attendanceLabels>

const statusStyles: Record<string, string> = {
    present: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
    absent: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300",
    late: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
    excused: "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-300",
    completed: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
    cancelled: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300",
    substituted: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
}

const neutralStyle =
    "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"

export function StatusBadge({ status, labels }: { status: string; labels: Labels }) {
    return (
        <span
            className={`inline-flex rounded-lg border px-2.5 py-1 text-xs font-semibold ${statusStyles[status] ?? neutralStyle}`}
        >
            {labels.statusNames[status] ?? status}
        </span>
    )
}

/** Two tabs that keep the two registers visibly separate on every attendance page. */
export function AttendanceTabs({
    active,
    labels,
}: {
    active: "hub" | "daily" | "class"
    labels: Labels
}) {
    const base = "rounded-lg px-4 py-2 text-sm font-semibold transition"
    const on = "bg-blue-600 text-white"
    const off = "bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"

    return (
        <nav className="mb-4 flex flex-wrap gap-2" aria-label={labels.hubTitle}>
            <Link href="/attendance/daily" className={`${base} ${active === "daily" ? on : off}`}>
                {labels.dailyTitle}
            </Link>
            <Link href="/attendance/sessions" className={`${base} ${active === "class" ? on : off}`}>
                {labels.sessionsTitle}
            </Link>
        </nav>
    )
}

/** Inside "Class attendance": timetable sessions vs subject records. */
export function SourceSwitch({
    active,
    labels,
    timetableEnabled,
    suffix,
}: {
    active: "timetable" | "subject"
    labels: Labels
    timetableEnabled: boolean
    suffix: string
}) {
    const base = "rounded-lg border px-3 py-1.5 text-xs font-semibold"
    const on = "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
    const off = "border-slate-300 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"

    return (
        <div className="mt-4 flex flex-wrap gap-2">
            {timetableEnabled ? (
                <Link
                    href={`/attendance/sessions?source=timetable${suffix}`}
                    className={`${base} ${active === "timetable" ? on : off}`}
                >
                    {labels.sourceTimetable}
                </Link>
            ) : null}
            <Link
                href={`/attendance/sessions?source=subject${suffix}`}
                className={`${base} ${active === "subject" ? on : off}`}
            >
                {labels.sourceSubject}
            </Link>
        </div>
    )
}

export function PageHeader({ title, subtitle, note }: { title: string; subtitle: string; note?: string }) {
    return (
        <header className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-5 text-white sm:px-6 sm:py-6">
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100">{subtitle}</p>
                {note ? <p className="mt-2 max-w-2xl text-xs leading-5 text-blue-100/90">{note}</p> : null}
            </div>
        </header>
    )
}

export function CountCards({
    counts,
    labels,
    notRecorded,
}: {
    counts: StatusCounts
    labels: Labels
    notRecorded?: number
}) {
    const items: { key: string; label: string; value: number }[] = [
        { key: "total", label: labels.records, value: counts.total },
        { key: "present", label: labels.present, value: counts.present },
        { key: "absent", label: labels.absent, value: counts.absent },
        { key: "late", label: labels.late, value: counts.late },
        { key: "excused", label: labels.excused, value: counts.excused },
        ...(notRecorded === undefined
            ? []
            : [{ key: "notRecorded", label: labels.notRecorded, value: notRecorded }]),
    ]

    return (
        <section className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {items.map((item) => (
                <div
                    key={item.key}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {item.label}
                    </p>
                    <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{item.value}</p>
                </div>
            ))}
        </section>
    )
}

/** Plain GET form: date + optional class. Works without client JavaScript. */
export function DateClassFilter({
    action,
    date,
    classId,
    classes,
    labels,
    previousHref,
    nextHref,
    hidden,
}: {
    action: string
    date: string
    classId: string | null
    classes: { id: string; name: string }[]
    labels: Labels
    previousHref: string
    nextHref: string
    hidden?: Record<string, string>
}) {
    const field =
        "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"

    return (
        <form
            method="get"
            action={action}
            className="mt-4 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
            {hidden
                ? Object.entries(hidden).map(([name, value]) => (
                    <input key={name} type="hidden" name={name} value={value} />
                ))
                : null}

            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                {labels.date}
                <input type="date" name="date" defaultValue={date} className={field} />
            </label>

            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                {labels.class}
                <select name="classId" defaultValue={classId ?? ""} className={field}>
                    <option value="">{labels.allClasses}</option>
                    {classes.map((item) => (
                        <option key={item.id} value={item.id}>
                            {item.name}
                        </option>
                    ))}
                </select>
            </label>

            <button
                type="submit"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
                {labels.apply}
            </button>

            <div className="ms-auto flex gap-2 text-sm">
                <Link href={previousHref} className="rounded-lg border border-slate-300 px-3 py-2 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
                    {labels.previousDay}
                </Link>
                <Link href={nextHref} className="rounded-lg border border-slate-300 px-3 py-2 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
                    {labels.nextDay}
                </Link>
            </div>
        </form>
    )
}

export const thClass =
    "whitespace-nowrap px-4 py-3 text-start text-xs font-semibold uppercase tracking-wide text-slate-500 sm:px-6 dark:text-slate-400"
export const tdClass = "px-4 py-3 sm:px-6 text-slate-800 dark:text-slate-100"

export type { Locale }
