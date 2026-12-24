"use client"

import { useMemo, useState } from "react"
import Link from "next/link"

type Row = {
    enrollmentId: string
    studentName: string
    status: string | null
    note: string | null
}

type FormLabels = {
    student: string
    status: string
    note: string
    present: string
    absent: string
    late: string
    excused: string
    notRecorded: string
    markAllPresent: string
    save: string
    saved: string
    saveFailed: string
    backToRegister: string
}

const STATUSES = ["present", "absent", "late", "excused"] as const

export default function DailyAttendanceForm({
    date,
    classId,
    rows,
    labels,
    backHref,
}: {
    date: string
    classId: string
    rows: Row[]
    labels: FormLabels
    backHref: string
}) {
    const [values, setValues] = useState<Record<string, { status: string | null; note: string }>>(
        () => Object.fromEntries(rows.map((row) => [row.enrollmentId, { status: row.status, note: row.note ?? "" }])),
    )
    const [saving, setSaving] = useState(false)
    const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null)

    const unmarked = useMemo(
        () => rows.filter((row) => !values[row.enrollmentId]?.status).length,
        [rows, values],
    )

    const statusLabel: Record<string, string> = {
        present: labels.present,
        absent: labels.absent,
        late: labels.late,
        excused: labels.excused,
    }

    function setStatus(id: string, status: string) {
        setValues((current) => ({ ...current, [id]: { ...current[id], status } }))
    }

    function setNote(id: string, note: string) {
        setValues((current) => ({ ...current, [id]: { ...current[id], note } }))
    }

    function markAllPresent() {
        setValues((current) =>
            Object.fromEntries(
                rows.map((row) => [
                    row.enrollmentId,
                    { ...current[row.enrollmentId], status: current[row.enrollmentId]?.status ?? "present" },
                ]),
            ),
        )
    }

    async function save() {
        const records = rows
            .filter((row) => values[row.enrollmentId]?.status)
            .map((row) => ({
                enrollmentId: row.enrollmentId,
                status: values[row.enrollmentId].status as string,
                note: values[row.enrollmentId].note.trim() || null,
            }))

        if (records.length === 0) return

        setSaving(true)
        setMessage(null)
        try {
            const response = await fetch("/api/daily-attendance", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ date, classId, records }),
            })
            const body = await response.json().catch(() => ({}))
            if (!response.ok) {
                setMessage({ kind: "error", text: body?.error ? `${labels.saveFailed} ${body.error}` : labels.saveFailed })
            } else {
                setMessage({ kind: "ok", text: labels.saved })
            }
        } catch {
            setMessage({ kind: "error", text: labels.saveFailed })
        } finally {
            setSaving(false)
        }
    }

    const field =
        "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"

    return (
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4 dark:border-slate-800">
                <button
                    type="button"
                    onClick={markAllPresent}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                    {labels.markAllPresent}
                </button>
                <span className="text-sm text-slate-500 dark:text-slate-400">
                    {labels.notRecorded}: {unmarked}
                </span>
                <Link href={backHref} className="ms-auto text-sm font-semibold text-blue-600 hover:underline">
                    {labels.backToRegister}
                </Link>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-sm">
                    <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/60">
                            <th className="px-4 py-3 text-start text-xs font-semibold uppercase text-slate-500">{labels.student}</th>
                            <th className="px-4 py-3 text-start text-xs font-semibold uppercase text-slate-500">{labels.status}</th>
                            <th className="px-4 py-3 text-start text-xs font-semibold uppercase text-slate-500">{labels.note}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => (
                            <tr key={row.enrollmentId} className="border-b border-slate-100 last:border-b-0 dark:border-slate-800">
                                <td className="px-4 py-3 font-semibold">{row.studentName}</td>
                                <td className="px-4 py-3">
                                    <fieldset className="flex flex-wrap gap-3">
                                        <legend className="sr-only">{row.studentName}</legend>
                                        {STATUSES.map((status) => (
                                            <label key={status} className="flex items-center gap-1.5">
                                                <input
                                                    type="radio"
                                                    name={`status-${row.enrollmentId}`}
                                                    checked={values[row.enrollmentId]?.status === status}
                                                    onChange={() => setStatus(row.enrollmentId, status)}
                                                />
                                                <span>{statusLabel[status]}</span>
                                            </label>
                                        ))}
                                    </fieldset>
                                </td>
                                <td className="px-4 py-3">
                                    <input
                                        type="text"
                                        maxLength={500}
                                        value={values[row.enrollmentId]?.note ?? ""}
                                        onChange={(event) => setNote(row.enrollmentId, event.target.value)}
                                        aria-label={`${labels.note}: ${row.studentName}`}
                                        className={field}
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 p-4 dark:border-slate-800">
                <button
                    type="button"
                    onClick={save}
                    disabled={saving || rows.length === unmarked}
                    className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                    {labels.save}
                </button>
                {message ? (
                    <p
                        role="status"
                        className={`text-sm font-medium ${message.kind === "ok" ? "text-emerald-600" : "text-rose-600"}`}
                    >
                        {message.text}
                    </p>
                ) : null}
            </div>
        </div>
    )
}
