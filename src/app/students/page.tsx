import { redirect } from "next/navigation"
import { and, eq } from "drizzle-orm"

import { requirePermission } from "@/auth/session"
import { getSchoolDB } from "@/db"
import StudentsManager from "@/components/students/StudentsManager"
import { getActiveAcademicYear } from "@/db/academic-year"
import { getStudentFullName } from "@/lib/student-name"
import { classHeads, coreSubjects, departmentHeads, teacherAssignments } from "@/db/schema"
import type { Role } from "@/auth/permissions"
import { getLocale } from "@/lib/i18n/server"
import { studentsUiTranslations } from "@/lib/i18n/translations"

export default async function StudentsPage() {
  const session = await requirePermission("students.read")
  const role = session.user.schoolRole as Role

  // This is an administrative directory, not the student/parent self-service profile.
  if (role === "student") redirect("/student")
  if (role === "parent") redirect("/parent")

  const db = await getSchoolDB()
  const locale = await getLocale()
  const labels = studentsUiTranslations[locale]
  const academicYear = await getActiveAcademicYear()
  const [allStudents, classes] = await Promise.all([
    db.query.students.findMany({
      with: {
        parentStudents: { with: { parent: true } },
        enrollments: { with: { class: true, academicYear: true } },
      },
      orderBy: (students, { asc }) => asc(students.firstName),
    }),
    db.query.schoolClases.findMany({ orderBy: (schoolClases, { asc }) => asc(schoolClases.gradeLevel) }),
  ])

  let visibleStudents = allStudents
  let visibleClassIds: Set<string> | null = null
  if (role === "head_of_class") {
    const assignments = await db.query.classHeads.findMany({
      where: and(eq(classHeads.userId, session.user.id), eq(classHeads.academicYearId, academicYear.id)),
    })
    const classIds = new Set(assignments.map((assignment) => assignment.classId))
    visibleClassIds = classIds
    visibleStudents = allStudents.filter((student) => student.enrollments.some((enrollment) =>
      enrollment.academicYearId === academicYear.id && classIds.has(enrollment.classId)
    ))
  } else if (role === "teacher") {
    const assignments = await db.query.teacherAssignments.findMany({
      where: and(eq(teacherAssignments.teacherId, session.user.id), eq(teacherAssignments.academicYearId, academicYear.id)),
    })
    const classIds = new Set(assignments.map((assignment) => assignment.classId))
    visibleClassIds = classIds
    visibleStudents = allStudents.filter((student) => student.enrollments.some((enrollment) =>
      enrollment.academicYearId === academicYear.id && classIds.has(enrollment.classId)
    ))
  } else if (role === "head_of_department") {
    const heads = await db.query.departmentHeads.findMany({
      where: and(eq(departmentHeads.userId, session.user.id), eq(departmentHeads.academicYearId, academicYear.id)),
    })
    const departmentIds = new Set(heads.map((head) => head.departmentId))
    const departmentSubjects = await db.query.subjects.findMany()
    const subjectIds = new Set(departmentSubjects.filter((subject) =>
      subject.departmentId && departmentIds.has(subject.departmentId)
    ).map((subject) => subject.id))
    const core = await db.query.coreSubjects.findMany({
      where: eq(coreSubjects.academicYearId, academicYear.id),
    })
    const classIds = new Set(core.filter((subject) => subjectIds.has(subject.subjectId)).map((subject) => subject.classId))
    visibleClassIds = classIds
    visibleStudents = allStudents.filter((student) => student.enrollments.some((enrollment) =>
      enrollment.academicYearId === academicYear.id && classIds.has(enrollment.classId)
    ))
  } else if (role !== "principal" && role !== "deputy") {
    redirect("/dashboard")
  }

  return (
    <main dir={locale === "ar" ? "rtl" : "ltr"} className="min-h-screen bg-slate-50 px-3 py-5 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:px-6 sm:py-7">
      <div className="mx-auto w-full max-w-7xl space-y-5">
        <header className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">{labels.Students}</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{labels["Manage students within your authorized school scope."]}</p>
        </header>
        <div className="min-w-0">
          <StudentsManager
            classes={classes.filter((schoolClass) => !visibleClassIds || visibleClassIds.has(schoolClass.id)).map((schoolClass) => ({ id: schoolClass.id, name: schoolClass.name, gradeLevel: schoolClass.gradeLevel }))}
            academicYearName={academicYear.name}
            students={visibleStudents.filter((student) => student.status !== "archived").map((student) => {
              const enrollment = student.enrollments.find((item) => item.academicYearId === academicYear.id)
              const parentLink = student.parentStudents[0]
              const parent = parentLink?.parent
              const canSeeParentContact = role === "principal" || role === "deputy" || role === "head_of_class"
              return {
                id: student.id,
                name: getStudentFullName(student),
                parentName: canSeeParentContact ? parent?.name ?? "" : "",
                parentPhone: canSeeParentContact ? parent?.phone ?? "" : "",
                classId: enrollment?.classId ?? "",
                className: enrollment?.class.name ?? labels["Not enrolled"],
              }
            })}
          />
        </div>
      </div>
    </main>
  )
}
