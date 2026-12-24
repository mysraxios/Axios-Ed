import { eq, and } from "drizzle-orm"

import { getSchoolDB } from "@/db"
import {
    teacherAssignments,
    classHeads,
    departmentHeads,
    subjects,
} from "@/db/schema"

type SchoolDb = Awaited<ReturnType<typeof getSchoolDB>>

/**
 * Server-side data scope for staff pages, mirroring the per-role filters that
 * /api/grades and /api/attendance already apply:
 *  - principal / deputy        -> everything
 *  - teacher                   -> classes and class+subject pairs they are assigned to
 *  - head_of_class             -> the classes they head
 *  - head_of_department        -> subjects belonging to their department(s)
 *  - any other role            -> nothing
 */
export type StaffScope =
    | { kind: "all" }
    | { kind: "teacher"; classIds: Set<string>; pairs: Set<string> }
    | { kind: "class_head"; classIds: Set<string> }
    | { kind: "department_head"; subjectIds: Set<string> }
    | { kind: "none" }

export async function getStaffScope(
    db: SchoolDb,
    user: { id: string; schoolRole?: string | null },
    academicYearId?: string,
): Promise<StaffScope> {
    const role = user.schoolRole

    if (role === "principal" || role === "deputy") {
        return { kind: "all" }
    }

    if (role === "teacher") {
        const rows = await db.query.teacherAssignments.findMany({
            where: academicYearId
                ? and(
                    eq(teacherAssignments.teacherId, user.id),
                    eq(teacherAssignments.academicYearId, academicYearId),
                )
                : eq(teacherAssignments.teacherId, user.id),
        })

        return {
            kind: "teacher",
            classIds: new Set(rows.map((row) => row.classId)),
            pairs: new Set(rows.map((row) => `${row.classId}:${row.subjectId}`)),
        }
    }

    if (role === "head_of_class") {
        const rows = await db.query.classHeads.findMany({
            where: academicYearId
                ? and(
                    eq(classHeads.userId, user.id),
                    eq(classHeads.academicYearId, academicYearId),
                )
                : eq(classHeads.userId, user.id),
        })

        return {
            kind: "class_head",
            classIds: new Set(rows.map((row) => row.classId)),
        }
    }

    if (role === "head_of_department") {
        const heads = await db.query.departmentHeads.findMany({
            where: academicYearId
                ? and(
                    eq(departmentHeads.userId, user.id),
                    eq(departmentHeads.academicYearId, academicYearId),
                )
                : eq(departmentHeads.userId, user.id),
        })
        const departmentIds = new Set(heads.map((head) => head.departmentId))
        const subjectRows = await db.select().from(subjects)

        return {
            kind: "department_head",
            subjectIds: new Set(
                subjectRows
                    .filter((subject) => subject.departmentId && departmentIds.has(subject.departmentId))
                    .map((subject) => subject.id),
            ),
        }
    }

    return { kind: "none" }
}

export function canSeeClass(scope: StaffScope, classId: string): boolean {
    switch (scope.kind) {
        case "all":
            return true
        case "teacher":
        case "class_head":
            return scope.classIds.has(classId)
        case "department_head":
            // A department head sees classes only through their department's subjects.
            return true
        default:
            return false
    }
}

export function canSeeAssessment(
    scope: StaffScope,
    assessment: { classId: string; subjectId: string },
): boolean {
    switch (scope.kind) {
        case "all":
            return true
        case "teacher":
            return scope.pairs.has(`${assessment.classId}:${assessment.subjectId}`)
        case "class_head":
            return scope.classIds.has(assessment.classId)
        case "department_head":
            return scope.subjectIds.has(assessment.subjectId)
        default:
            return false
    }
}

/**
 * Daily (school-day) register visibility: principal/deputy see every class,
 * class heads and teachers see their own classes. Department heads and others see none.
 */
export function canSeeDailyClass(scope: StaffScope, classId: string): boolean {
    switch (scope.kind) {
        case "all":
            return true
        case "teacher":
        case "class_head":
            return scope.classIds.has(classId)
        default:
            return false
    }
}

/**
 * Who may record the daily register: principal/deputy for every class and
 * the class head for their own class. Teachers record subject/session attendance instead.
 */
export function canRecordDailyClass(scope: StaffScope, classId: string): boolean {
    switch (scope.kind) {
        case "all":
            return true
        case "class_head":
            return scope.classIds.has(classId)
        default:
            return false
    }
}
