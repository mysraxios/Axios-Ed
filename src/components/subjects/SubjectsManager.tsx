"use client"

import { useState, type FormEvent } from "react"
import {
    BookOpen,
    Pencil,
    Plus,
    Search,
    Save,
    Trash2,
    X,
} from "lucide-react"

type Department = {
    id: string
    name: string
}

type Subject = {
    id: string
    name: string
    departmentId: string | null
}

type Props = {
    departments: Department[]
    subjects: Subject[]
}

const controlClassName =
    "h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500 dark:hover:border-slate-600"

const secondaryButtonClassName =
    "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/15 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"

export default function SubjectsManager({
    departments,
    subjects,
}: Props) {
    const [name, setName] = useState("")
    const [departmentId, setDepartmentId] = useState("")
    const [search, setSearch] = useState("")
    const [filterDepartmentId, setFilterDepartmentId] = useState("")
    const [loading, setLoading] = useState(false)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [editingName, setEditingName] = useState("")
    const [editingDepartmentId, setEditingDepartmentId] = useState("")
    const [error, setError] = useState("")

    const filteredSubjects = subjects.filter((subject) => {
        const matchesSearch = subject.name
            .toLocaleLowerCase()
            .includes(search.trim().toLocaleLowerCase())
        const matchesDepartment =
            !filterDepartmentId || subject.departmentId === filterDepartmentId
        return matchesSearch && matchesDepartment
    })

    function stopEditing() {
        setEditingId(null)
        setEditingName("")
        setEditingDepartmentId("")
    }

    async function createSubject(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (!name.trim() || !departmentId) {
            setError("Enter a subject name and choose a department.")
            return
        }

        setLoading(true)
        setError("")

        try {
            const response = await fetch("/api/subjects", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: name.trim(),
                    departmentId,
                }),
            })
            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || "Failed to create subject.")
            }

            window.location.reload()
        } catch (caught) {
            setError(
                caught instanceof Error
                    ? caught.message
                    : "Failed to create subject.",
            )
        } finally {
            setLoading(false)
        }
    }

    async function updateSubject(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        if (!editingId || !editingName.trim() || !editingDepartmentId) {
            setError("Enter a subject name and choose a department.")
            return
        }

        setLoading(true)
        setError("")

        try {
            const response = await fetch("/api/subjects", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: editingId,
                    name: editingName.trim(),
                    departmentId: editingDepartmentId,
                }),
            })
            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || "Failed to update subject.")
            }

            window.location.reload()
        } catch (caught) {
            setError(
                caught instanceof Error
                    ? caught.message
                    : "Failed to update subject.",
            )
        } finally {
            setLoading(false)
        }
    }

    async function deleteSubject(id: string) {
        if (!confirm("Delete this subject?")) return

        setLoading(true)
        setError("")

        try {
            const response = await fetch("/api/subjects", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id }),
            })
            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error || "Failed to delete subject.")
            }

            window.location.reload()
        } catch (caught) {
            setError(
                caught instanceof Error
                    ? caught.message
                    : "Failed to delete subject.",
            )
        } finally {
            setLoading(false)
        }
    }

    return (
        <section className="space-y-4">
            {error && (
                <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
                >
                    {error}
                </div>
            )}

            <div className="grid items-start gap-5 xl:grid-cols-[minmax(280px,0.82fr)_minmax(0,1.6fr)]">
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                    <div className="mb-5 flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                            <Plus size={19} aria-hidden="true" />
                        </span>
                        <div>
                            <h2 className="text-base font-bold text-slate-900 dark:text-white">
                                Add a subject
                            </h2>
                            <p className="mt-1 text-sm leading-5 text-slate-500 dark:text-slate-400">
                                Add a subject to an academic department.
                            </p>
                        </div>
                    </div>

                    <form onSubmit={createSubject} className="space-y-4">
                        <div>
                            <label
                                htmlFor="new-subject-name"
                                className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                            >
                                Subject name
                            </label>
                            <input
                                id="new-subject-name"
                                value={name}
                                onChange={(event) => {
                                    setName(event.target.value)
                                    setError("")
                                }}
                                placeholder="e.g. Mathematics"
                                autoComplete="off"
                                className={controlClassName}
                                disabled={loading}
                                required
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="new-subject-department"
                                className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200"
                            >
                                Department
                            </label>
                            <select
                                id="new-subject-department"
                                value={departmentId}
                                onChange={(event) => {
                                    setDepartmentId(event.target.value)
                                    setError("")
                                }}
                                className={controlClassName}
                                disabled={loading || departments.length === 0}
                                required
                            >
                                <option value="">Select a department</option>
                                {departments.map((department) => (
                                    <option key={department.id} value={department.id}>
                                        {department.name}
                                    </option>
                                ))}
                            </select>
                            {departments.length === 0 && (
                                <p className="mt-2 text-xs leading-5 text-amber-700 dark:text-amber-300">
                                    Create a department before adding subjects.
                                </p>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={loading || departments.length === 0}
                            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/25 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <Plus size={17} aria-hidden="true" />
                            {loading ? "Saving..." : "Add subject"}
                        </button>
                    </form>
                </section>

                <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="border-b border-slate-200 p-5 dark:border-slate-800 sm:p-6">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                                    Subject directory
                                </h2>
                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    Browse and maintain your school subjects.
                                </p>
                            </div>
                            <span className="inline-flex w-fit items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                {filteredSubjects.length} shown
                            </span>
                        </div>

                        <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(180px,0.55fr)]">
                            <div className="relative">
                                <label htmlFor="subject-search" className="sr-only">
                                    Search subjects
                                </label>
                                <Search
                                    size={17}
                                    aria-hidden="true"
                                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                                />
                                <input
                                    id="subject-search"
                                    type="search"
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder="Search subjects"
                                    className={`${controlClassName} pl-10`}
                                />
                            </div>
                            <div>
                                <label htmlFor="subject-department-filter" className="sr-only">
                                    Filter by department
                                </label>
                                <select
                                    id="subject-department-filter"
                                    value={filterDepartmentId}
                                    onChange={(event) => setFilterDepartmentId(event.target.value)}
                                    className={controlClassName}
                                >
                                    <option value="">All departments</option>
                                    {departments.map((department) => (
                                        <option key={department.id} value={department.id}>
                                            {department.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>

                    {filteredSubjects.length > 0 ? (
                        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                            {filteredSubjects.map((subject) => {
                                const department = departments.find(
                                    (item) => item.id === subject.departmentId,
                                )
                                const isEditing = editingId === subject.id

                                return (
                                    <li key={subject.id} className="p-4 sm:px-6">
                                        {isEditing ? (
                                            <form
                                                onSubmit={updateSubject}
                                                className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(180px,0.7fr)_auto_auto]"
                                            >
                                                <div>
                                                    <label
                                                        htmlFor={`edit-subject-name-${subject.id}`}
                                                        className="sr-only"
                                                    >
                                                        Subject name
                                                    </label>
                                                    <input
                                                        id={`edit-subject-name-${subject.id}`}
                                                        value={editingName}
                                                        onChange={(event) =>
                                                            setEditingName(event.target.value)
                                                        }
                                                        className={controlClassName}
                                                        disabled={loading}
                                                        required
                                                        autoFocus
                                                    />
                                                </div>
                                                <div>
                                                    <label
                                                        htmlFor={`edit-subject-department-${subject.id}`}
                                                        className="sr-only"
                                                    >
                                                        Department
                                                    </label>
                                                    <select
                                                        id={`edit-subject-department-${subject.id}`}
                                                        value={editingDepartmentId}
                                                        onChange={(event) =>
                                                            setEditingDepartmentId(event.target.value)
                                                        }
                                                        className={controlClassName}
                                                        disabled={loading}
                                                        required
                                                    >
                                                        <option value="">Select department</option>
                                                        {departments.map((item) => (
                                                            <option key={item.id} value={item.id}>
                                                                {item.name}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <button
                                                    type="submit"
                                                    disabled={loading || departments.length === 0}
                                                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3.5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/20 disabled:opacity-50"
                                                >
                                                    <Save size={16} aria-hidden="true" />
                                                    Save
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={stopEditing}
                                                    disabled={loading}
                                                    className={secondaryButtonClassName}
                                                >
                                                    <X size={16} aria-hidden="true" />
                                                    Cancel
                                                </button>
                                            </form>
                                        ) : (
                                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                                    <BookOpen size={18} aria-hidden="true" />
                                                </span>
                                                <div className="min-w-0 flex-1">
                                                    <p className="break-words font-semibold text-slate-900 dark:text-white">
                                                        {subject.name}
                                                    </p>
                                                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                                        {department?.name ?? "No department"}
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-2 sm:ml-auto">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setError("")
                                                            setEditingId(subject.id)
                                                            setEditingName(subject.name)
                                                            setEditingDepartmentId(subject.departmentId ?? "")
                                                        }}
                                                        disabled={loading}
                                                        aria-label={`Edit ${subject.name}`}
                                                        className={`${secondaryButtonClassName} flex-1 sm:flex-none`}
                                                    >
                                                        <Pencil size={15} aria-hidden="true" />
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => deleteSubject(subject.id)}
                                                        disabled={loading}
                                                        aria-label={`Delete ${subject.name}`}
                                                        className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-3.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-500/15 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-900 dark:bg-slate-900 dark:text-red-300 dark:hover:bg-red-950/40 sm:flex-none"
                                                    >
                                                        <Trash2 size={15} aria-hidden="true" />
                                                        Delete
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </li>
                                )
                            })}
                        </ul>
                    ) : (
                        <div className="px-5 py-12 text-center sm:px-6">
                            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                                <BookOpen size={21} aria-hidden="true" />
                            </span>
                            <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
                                {subjects.length === 0
                                    ? "No subjects yet"
                                    : "No matching subjects"}
                            </h3>
                            <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
                                {subjects.length === 0
                                    ? "Add your first subject using the form."
                                    : "Try another search or choose a different department."}
                            </p>
                        </div>
                    )}
                </section>
            </div>
        </section>
    )
}
