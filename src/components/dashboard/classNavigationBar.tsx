"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
    GraduationCap,
    ArrowUpLeft,
    BookOpen,
} from "lucide-react"

type SchoolClass = {
    id: string
    name: string
    gradeLevel: number
}

const palettes = [
    {
        active: "from-blue-600 to-indigo-600",
        inactive: "border-blue-100 bg-blue-50/70 hover:border-blue-300 hover:bg-blue-100/70 dark:border-blue-900/60 dark:bg-blue-950/30 dark:hover:bg-blue-900/40",
        text: "text-blue-700 dark:text-blue-300",
        icon: "bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300",
    },
    {
        active: "from-emerald-600 to-teal-600",
        inactive: "border-emerald-100 bg-emerald-50/70 hover:border-emerald-300 hover:bg-emerald-100/70 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:hover:bg-emerald-900/40",
        text: "text-emerald-700 dark:text-emerald-300",
        icon: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300",
    },
    {
        active: "from-orange-500 to-amber-500",
        inactive: "border-orange-100 bg-orange-50/70 hover:border-orange-300 hover:bg-orange-100/70 dark:border-orange-900/60 dark:bg-orange-950/30 dark:hover:bg-orange-900/40",
        text: "text-orange-700 dark:text-orange-300",
        icon: "bg-orange-100 text-orange-700 dark:bg-orange-900/60 dark:text-orange-300",
    },
    {
        active: "from-violet-600 to-purple-600",
        inactive: "border-violet-100 bg-violet-50/70 hover:border-violet-300 hover:bg-violet-100/70 dark:border-violet-900/60 dark:bg-violet-950/30 dark:hover:bg-violet-900/40",
        text: "text-violet-700 dark:text-violet-300",
        icon: "bg-violet-100 text-violet-700 dark:bg-violet-900/60 dark:text-violet-300",
    },
    {
        active: "from-rose-600 to-pink-600",
        inactive: "border-rose-100 bg-rose-50/70 hover:border-rose-300 hover:bg-rose-100/70 dark:border-rose-900/60 dark:bg-rose-950/30 dark:hover:bg-rose-900/40",
        text: "text-rose-700 dark:text-rose-300",
        icon: "bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300",
    },
]

export default function ClassNavigationBar() {
    const pathname = usePathname() || "/"

    const [classes, setClasses] = useState<SchoolClass[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const controller = new AbortController()

        async function loadClasses() {
            try {
                const response = await fetch("/api/navigation/classes", {
                    cache: "no-store",
                    signal: controller.signal,
                })

                if (!response.ok) {
                    setClasses([])
                    return
                }

                const data: unknown = await response.json()

                if (Array.isArray(data)) {
                    setClasses(data)
                }
            } catch (error) {
                if (
                    error instanceof Error &&
                    error.name !== "AbortError"
                ) {
                    console.error("Failed to load classes:", error)
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        void loadClasses()

        return () => controller.abort()
    }, [])

    if (loading || classes.length === 0) {
        return null
    }

    return (
        <nav
            aria-label="Class navigation"
            className="
                relative z-30
                border-b border-slate-200/80
                bg-white/90
                backdrop-blur-xl
                dark:border-slate-800
                dark:bg-slate-900/90
            "
        >
            <div className="mx-auto w-full max-w-[1600px] px-4 py-4 sm:px-6 lg:px-8">

                {/* Section heading */}
                <div className="mb-3 flex items-center gap-2">
                    <div className="
                        flex size-9 items-center justify-center
                        rounded-xl bg-indigo-100
                        text-indigo-700
                        dark:bg-indigo-900/40 dark:text-indigo-300
                    ">
                        <GraduationCap size={20} />
                    </div>

                    <div>
                        <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                            الفصول الدراسية
                        </h2>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            اختر الفصل للوصول إلى تفاصيله
                        </p>
                    </div>

                    <span className="
                        ms-auto rounded-full
                        bg-slate-100 px-3 py-1
                        text-xs font-semibold text-slate-600
                        dark:bg-slate-800 dark:text-slate-300
                    ">
                        {classes.length} فصول
                    </span>
                </div>

                {/* Responsive class cards */}
                <div className="
                    grid w-full
                    grid-cols-2 gap-2
                    sm:grid-cols-3
                    lg:grid-cols-4
                    xl:grid-cols-5
                    2xl:grid-cols-6
                ">
                    {classes.map((schoolClass, index) => {
                        const href = `/classes/${schoolClass.id}`

                        const active =
                            pathname === href ||
                            pathname.startsWith(`${href}/`)

                        const palette = palettes[index % palettes.length]

                        return (
                            <Link
                                key={schoolClass.id}
                                href={href}
                                aria-current={active ? "page" : undefined}
                                className={`
                                    group relative min-w-0
                                    overflow-hidden rounded-2xl
                                    border p-3
                                    transition-all duration-300
                                    ease-out
                                    hover:-translate-y-1
                                    hover:shadow-lg
                                    active:scale-[0.98]
                                    motion-reduce:transform-none
                                    motion-reduce:transition-none
                                    focus-visible:outline-none
                                    focus-visible:ring-2
                                    focus-visible:ring-indigo-500
                                    focus-visible:ring-offset-2
                                    ${
                                        active
                                            ? `border-transparent bg-gradient-to-br ${palette.active} text-white shadow-md`
                                            : palette.inactive
                                    }
                                `}
                            >
                                <div className="flex items-center gap-2.5">

                                    <div className={`
                                        flex size-10 shrink-0
                                        items-center justify-center
                                        rounded-xl transition-transform
                                        duration-300
                                        group-hover:scale-110
                                        ${
                                            active
                                                ? "bg-white/20 text-white"
                                                : palette.icon
                                        }
                                    `}>
                                        <BookOpen size={19} />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <p className={`
                                            truncate text-sm font-bold
                                            ${
                                                active
                                                    ? "text-white"
                                                    : "text-slate-800 dark:text-slate-100"
                                            }
                                        `}>
                                            {schoolClass.name}
                                        </p>

                                        <p className={`
                                            mt-1 text-[11px] font-medium
                                            ${
                                                active
                                                    ? "text-white/80"
                                                    : palette.text
                                            }
                                        `}>
                                            الصف {schoolClass.gradeLevel}
                                        </p>
                                    </div>

                                    <ArrowUpLeft
                                        size={16}
                                        className={`
                                            shrink-0 transition-all
                                            duration-300
                                            group-hover:-translate-x-1
                                            group-hover:-translate-y-1
                                            ${
                                                active
                                                    ? "text-white/90"
                                                    : "text-slate-400"
                                            }
                                        `}
                                    />
                                </div>

                                {active && (
                                    <div className="
                                        absolute bottom-0 start-0
                                        h-1 w-full bg-white/40
                                    " />
                                )}
                            </Link>
                        )
                    })}
                </div>
            </div>
        </nav>
    )
}