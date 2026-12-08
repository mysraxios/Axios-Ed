
import { requirePermission } from "@/auth/session"
import { getSchoolDB } from "@/db"
import SubjectsManager from "@/components/subjects/SubjectsManager"
import { BookOpen, Layers3 } from "lucide-react"

export default async function SubjectsPage() {
    await requirePermission("subjects.read")

    const db = await getSchoolDB()

    const departments =
        await db.query.departments.findMany({
            with: {
                subjects: true,
            },
            orderBy: (departments, { asc }) =>
                asc(departments.name),
        })

    const subjects = departments.flatMap(
        (department) =>
            department.subjects,
    )

    return (
        <main className="min-w-0 pb-8">
            <div className="mx-auto w-full max-w-7xl space-y-6">
                <header className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-col gap-6 p-5 sm:p-7 lg:flex-row lg:items-center lg:justify-between lg:p-8">
                        <div className="flex min-w-0 items-start gap-4">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/20">
                                <BookOpen size={23} strokeWidth={1.8} aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                                <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700 dark:text-indigo-300">
                                    Academic setup
                                </p>
                                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
                                    Subjects
                                </h1>
                                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300 sm:text-base">
                                    Organize the subjects taught at your school and keep each one connected to its department.
                                </p>
                            </div>
                        </div>

                        <dl className="grid grid-cols-2 gap-3 lg:w-[320px] lg:shrink-0">
                            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950/60">
                                <dt className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    <BookOpen size={15} aria-hidden="true" />
                                    Subjects
                                </dt>
                                <dd className="mt-2 text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
                                    {subjects.length}
                                </dd>
                            </div>
                            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950/60">
                                <dt className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    <Layers3 size={15} aria-hidden="true" />
                                    Departments
                                </dt>
                                <dd className="mt-2 text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
                                    {departments.length}
                                </dd>
                            </div>
                        </dl>
                    </div>
                </header>

                <SubjectsManager
                    departments={departments.map(
                        (department) => ({
                            id: department.id,
                            name: department.name,
                        }),
                    )}
                    subjects={subjects.map(
                        (subject) => ({
                            id: subject.id,
                            name: subject.name,
                            departmentId:
                                subject.departmentId,
                        }),
                    )}
                />
            </div>
        </main>
    )
}

