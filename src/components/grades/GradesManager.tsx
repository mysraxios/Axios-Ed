"use client"

import { useState } from "react"
import { useLanguage } from "@/components/providers/LanguageProvider"
import { gradesUiTranslations } from "@/lib/i18n/translations"

type AssessmentEnrollment = {
    id: string
    student: {
        name: string
    }
}

type Assessment = {
    id: string
    name: string
    maxScore: number
    subjectId: string
    classId: string
    kind: "test" | "exam"
    pendingEnrollments: AssessmentEnrollment[]
}

type Subject = {
    id: string
    name: string
}

type Props = {
    assessments: Assessment[]
    subjects: Subject[]
    hasSelectedClass: boolean
}

export default function GradesManager({
    assessments,
    subjects,
    hasSelectedClass,
}: Props) {
    const { locale, direction } = useLanguage()
    const labels = gradesUiTranslations[locale]
    const [assessment, setAssessment] = useState("")
    const [scores, setScores] = useState<Record<string, string>>({})
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState("")

    const selected = assessments.find(
        (item) => `${item.kind}-${item.id}` === assessment,
    )

    function getSubjectName(subjectId: string) {
        return subjects.find((subject) => subject.id === subjectId)?.name
            ?? labels.unknownSubject
    }

    async function save() {
        if (!selected) return

        setSaving(true)
        setError("")

        try {
            for (const enrollment of selected.pendingEnrollments) {
                const score = scores[enrollment.id]
                if (score === undefined || score === "") continue

                const numericScore = Number(score)
                if (
                    !Number.isFinite(numericScore)
                    || numericScore < 0
                    || numericScore > selected.maxScore
                ) {
                    throw new Error(
                        labels.invalidScore.replace("{student}", enrollment.student.name),
                    )
                }

                const response = await fetch("/api/grades", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        studentEnrollmentId: enrollment.id,
                        score: numericScore,
                        ...(selected.kind === "test"
                            ? { testId: selected.id }
                            : { examId: selected.id }),
                    }),
                })

                if (!response.ok) {
                    const data = await response.json()
                    throw new Error(data.error ?? labels.saveFailed)
                }
            }

            window.location.reload()
        } catch (saveError) {
            setError(
                saveError instanceof Error
                    ? saveError.message
                    : labels.saveFailed,
            )
        } finally {
            setSaving(false)
        }
    }

    const panelClass = "min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
    const inputClass = "min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus-visible:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"

    return (
        <section
            dir={direction}
            className={panelClass}
            aria-labelledby="grades-entry-title"
        >
            <header className="border-b border-slate-200 px-4 py-4 dark:border-slate-800 sm:px-6">
                <h2
                    id="grades-entry-title"
                    className="text-lg font-semibold text-slate-950 dark:text-white"
                >
                    {labels.enterGrades}
                </h2>
                <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">
                    {labels.description}
                </p>
            </header>

            <div className="space-y-5 p-4 sm:p-6">
                {!hasSelectedClass ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center dark:border-slate-700 dark:bg-slate-950/50">
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                            {labels.chooseClass}
                        </p>
                        <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">
                            {labels.chooseClassDescription}
                        </p>
                    </div>
                ) : assessments.length === 0 ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                        <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                            {labels.allComplete}
                        </p>
                        <p className="mt-1 text-sm leading-6 text-emerald-800 dark:text-emerald-300">
                            {labels.noMissingGrades}
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="max-w-2xl">
                            <label
                                htmlFor="grade-assessment"
                                className="mb-1.5 block text-sm font-medium text-slate-800 dark:text-slate-200"
                            >
                                {labels.assessment}
                            </label>
                            <select
                                id="grade-assessment"
                                className={inputClass}
                                value={assessment}
                                onChange={(event) => {
                                    setAssessment(event.target.value)
                                    setScores({})
                                    setError("")
                                }}
                            >
                                <option value="">{labels.selectAssessment}</option>
                                {assessments.map((item) => (
                                    <option
                                        key={`${item.kind}-${item.id}`}
                                        value={`${item.kind}-${item.id}`}
                                    >
                                        {getSubjectName(item.subjectId)}: {item.name}
                                        {" ("}
                                        {item.kind === "test" ? labels.test : labels.exam}
                                        {", "}
                                        {labels.maxScore.toLowerCase()} {item.maxScore}
                                        {", "}
                                        {item.pendingEnrollments.length} {labels.pending}
                                        {")"}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {selected && (
                            <>
                                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-950/60">
                                    <div className="min-w-0">
                                        <p className="break-words text-sm font-semibold text-slate-900 dark:text-white">
                                            {getSubjectName(selected.subjectId)}: {selected.name}
                                        </p>
                                        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                                            {selected.kind === "test" ? labels.test : labels.exam}
                                            {" · "}
                                            {labels.maxScore}: {selected.maxScore}
                                        </p>
                                    </div>
                                    <span className="shrink-0 rounded-full bg-blue-50 px-3 py-1 text-sm font-medium tabular-nums text-blue-800 dark:bg-blue-950/60 dark:text-blue-200">
                                        {selected.pendingEnrollments.length} {labels.pending}
                                    </span>
                                </div>

                                <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                                    <div className="hidden grid-cols-[minmax(0,1fr)_10rem] gap-4 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 dark:bg-slate-950/60 dark:text-slate-300 sm:grid">
                                        <span>{labels.student}</span>
                                        <span>{labels.score}</span>
                                    </div>
                                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                                        {selected.pendingEnrollments.map((enrollment) => {
                                            const inputId = `grade-${enrollment.id}`
                                            return (
                                                <div
                                                    key={enrollment.id}
                                                    className="grid gap-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_10rem] sm:items-center sm:gap-4"
                                                >
                                                    <label
                                                        htmlFor={inputId}
                                                        className="break-words text-sm font-medium text-slate-900 dark:text-slate-100"
                                                    >
                                                        {enrollment.student.name}
                                                    </label>
                                                    <div className="relative">
                                                        <span className="mb-1 block text-xs text-slate-600 dark:text-slate-400 sm:sr-only">
                                                            {labels.score}
                                                        </span>
                                                        <input
                                                            id={inputId}
                                                            className={`${inputClass} pe-14`}
                                                            type="number"
                                                            min="0"
                                                            max={selected.maxScore}
                                                            step="1"
                                                            inputMode="numeric"
                                                            value={scores[enrollment.id] ?? ""}
                                                            onChange={(event) => {
                                                                setScores((current) => ({
                                                                    ...current,
                                                                    [enrollment.id]: event.target.value,
                                                                }))
                                                                setError("")
                                                            }}
                                                            aria-label={`${labels.score}: ${enrollment.student.name}`}
                                                            placeholder="0"
                                                        />
                                                        <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 dark:text-slate-400">
                                                            / {selected.maxScore}
                                                        </span>
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </div>

                                {error && (
                                    <p
                                        role="alert"
                                        className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300"
                                    >
                                        {error}
                                    </p>
                                )}

                                <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                                    <p className="text-sm text-slate-600 dark:text-slate-400">
                                        {labels.leaveBlank}
                                    </p>
                                    <button
                                        type="button"
                                        disabled={saving}
                                        onClick={save}
                                        className="inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white outline-none transition-colors hover:bg-blue-800 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 active:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-60 dark:focus-visible:ring-offset-slate-900"
                                    >
                                        {saving ? labels.saving : labels.saveGrades}
                                    </button>
                                </div>
                            </>
                        )}
                    </>
                )}
            </div>
        </section>
    )
}
