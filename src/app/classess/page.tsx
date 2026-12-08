
// import { requirePermission } from "@/auth/session"
// import { getSchoolDB } from "@/db"
// import ClassesManager from "@/components/classess/ClassesManager"

// export default async function ClassesPage() {
//     await requirePermission("classes.read")

//     const db = await getSchoolDB()

//     const classes =
//         await db.query.schoolClases.findMany({
//             orderBy: (schoolClases, { asc }) =>
//                 asc(schoolClases.gradeLevel),
//         })

//     return (
//         <main className="min-w-0">
//             <div className="mx-auto w-full max-w-6xl">
//                 <div className="mb-6 sm:mb-8 bg-blue-800">
//                     <h1 className="text-2xl font-bold tracking-tight text-slate-100 dark:text-white sm:text-3xl">
//                         Classes
//                     </h1>

//                     <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300 dark:text-slate-400 sm:text-base">
//                         Manage your school classes and
//                         organize students by grade level.
//                     </p>
//                 </div>

//                 <ClassesManager
//                     classes={classes.map(
//                         (schoolClass) => ({
//                             id: schoolClass.id,
//                             name: schoolClass.name,
//                             gradeLevel:
//                                 schoolClass.gradeLevel,
//                         }),
//                     )}
//                 />
//             </div>
//         </main>
//     )
// }



import { requirePermission } from "@/auth/session"
import { getSchoolDB } from "@/db"
import ClassesManager from "@/components/classess/ClassesManager"
import { getLocale } from "@/lib/i18n/server"
import { classesUiTranslations } from "@/lib/i18n/translations"

export default async function ClassesPage() {
    await requirePermission("classes.read")

    const db = await getSchoolDB()
    const locale = await getLocale()
    const labels = classesUiTranslations[locale]

    const classes =
        await db.query.schoolClases.findMany({
            orderBy: (schoolClases, { asc }) =>
                asc(schoolClases.gradeLevel),
        })

    return (
        <main dir={locale === "ar" ? "rtl" : "ltr"} className="min-w-0 min-h-dvh bg-slate-50 px-3 py-5 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:px-6 sm:py-7">
            <div className="mx-auto w-full max-w-7xl space-y-5">
                <header className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">{labels.title}</h1>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400 sm:text-base">
                        {labels.description}
                    </p>
                </header>
                <ClassesManager
                    classes={classes.map((schoolClass) => ({
                        id: schoolClass.id,
                        name: schoolClass.name,
                        gradeLevel: schoolClass.gradeLevel,
                    }))}
                />
            </div>
        </main>
    )
}

