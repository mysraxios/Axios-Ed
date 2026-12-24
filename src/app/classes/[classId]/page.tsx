
import { notFound, redirect } from "next/navigation"
import { getRoleHomeRoute } from "@/lib/role-routing"

import { requirePermission } from "@/auth/session"
import { getSchoolDB } from "@/db"
import { academicYears, schoolClases } from "@/db/schema"
import { getLocale } from "@/lib/i18n/server"
import { localeDirections } from "@/lib/i18n/translations"
import ClassOverviewDashboard from "@/components/dashboard/classes/classOverviewDashboard"
type Props = {
    params: Promise<{
        classId: string
    }>
}

export default async function ClassDetailsPage({
    params,
}: Props) {
    const accessSession = await requirePermission("results.read")

    // SECURITY SA-14: parents and students hold results.read for their own portal only.
    // This staff page shows class data, so it is closed to them.
    if (
        accessSession.user.schoolRole === "parent" ||
        accessSession.user.schoolRole === "student"
    ) {
        redirect(getRoleHomeRoute(accessSession.user.schoolRole))
    }

    const { classId } = await params

    const db = await getSchoolDB()

    const locale = await getLocale()

    const schoolClass =
        await db.query.schoolClases.findFirst({
            where: (table, { eq }) =>
                eq(table.id, classId),
        })

    if (!schoolClass) {
        notFound()
    }

    const years =
        await db.query.academicYears.findMany({
            orderBy: (table, { desc }) =>
                desc(table.startDate),
        })

    const academicYearsList = years.map(year => ({
        id: year.id,
        name: year.name,
        startDate: year.startDate,
        endDate: year.endDate,
        isActive: year.isActive,
    }))

    const initialYear =
        academicYearsList.find(year => year.isActive) ??
        academicYearsList[0] ??
        null

    return (
        <main
            dir={localeDirections[locale]}
            className="
                min-h-dvh min-w-0
                bg-slate-50
                px-3 py-5
                text-slate-900
                dark:bg-slate-950
                dark:text-slate-100
                sm:px-5 sm:py-7
                lg:px-7
            "
        >
            <div className="mx-auto w-full max-w-[1600px]">
                <ClassOverviewDashboard
                    classId={schoolClass.id}
                    className={schoolClass.name}
                    gradeLevel={schoolClass.gradeLevel}
                    academicYears={academicYearsList}
                    initialAcademicYearId={
                        initialYear?.id ?? ""
                    }
                    locale={locale}
                />
            </div>
        </main>
    )
}
