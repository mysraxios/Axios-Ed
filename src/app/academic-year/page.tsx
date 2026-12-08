import { requirePermission } from "@/auth/session"
import { getSchoolDB } from "@/db"

import AcademicYearsManager from "@/components/academic-years/AcademicYearsManager"

export default async function AcademicYearsPage() {

    await requirePermission(
        "academicYears.read",
    )

    const db = await getSchoolDB()

    const academicYears =
        await db.query.academicYears.findMany({
            orderBy: (academicYears, { asc }) =>
                asc(academicYears.startDate),
        })

    return (
        <AcademicYearsManager
            initialAcademicYears={academicYears}
        />
    )
}
