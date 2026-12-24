import { and, eq } from "drizzle-orm"
import { NextResponse } from "next/server"

import { requirePermission } from "@/auth/session"
import type { Role } from "@/auth/permissions"
import { getSchoolDB } from "@/db"
import {
    academicYears,
    classHeads,
    departmentHeads,
    schoolClases,
    teacherAssignments,
} from "@/db/schema"

export async function GET() {
    try {
        const session = await requirePermission("classes.read")
        const role = session.user.schoolRole as Role
        const userId = session.user.id

        const db = await getSchoolDB()

        // School leadership can see every school class.
        if (role === "principal" || role === "deputy") {
            const classes = await db.query.schoolClases.findMany({
                orderBy: (table, { asc }) => asc(table.gradeLevel),
            })

            return NextResponse.json(classes)
        }

        // Only academic roles with an explicit class scope
        // can see the class navigation.
        if (
            role !== "teacher" &&
            role !== "head_of_class" &&
            role !== "head_of_department"
        ) {
            return NextResponse.json([])
        }

        const activeYear = await db.query.academicYears.findFirst({
            where: eq(academicYears.isActive, true),
        })

        if (!activeYear) {
            return NextResponse.json([])
        }

        let allowedClassIds: string[] = []

        if (role === "teacher") {
            const assignments = await db.query.teacherAssignments.findMany({
                where: and(
                    eq(teacherAssignments.teacherId, userId),
                    eq(teacherAssignments.academicYearId, activeYear.id),
                ),
            })

            allowedClassIds = assignments.map(item => item.classId)
        }

        if (role === "head_of_class") {
            const assignments = await db.query.classHeads.findMany({
                where: and(
                    eq(classHeads.userId, userId),
                    eq(classHeads.academicYearId, activeYear.id),
                ),
            })

            allowedClassIds = assignments.map(item => item.classId)
        }

        if (role === "head_of_department") {
            const departmentHead = await db.query.departmentHeads.findFirst({
                where: and(
                    eq(departmentHeads.userId, userId),
                    eq(departmentHeads.academicYearId, activeYear.id),
                ),
            })

            if (!departmentHead) {
                return NextResponse.json([])
            }

            const assignments = await db.query.teacherAssignments.findMany({
                where: eq(
                    teacherAssignments.academicYearId,
                    activeYear.id,
                ),
                with: {
                    subject: true,
                },
            })

            allowedClassIds = assignments
                .filter(
                    item =>
                        item.subject.departmentId === departmentHead.departmentId,
                )
                .map(item => item.classId)
        }

        const uniqueClassIds = [...new Set(allowedClassIds)]

        if (uniqueClassIds.length === 0) {
            return NextResponse.json([])
        }

        const allClasses = await db.query.schoolClases.findMany({
            orderBy: (table, { asc }) => asc(table.gradeLevel),
        })

        const visibleClasses = allClasses.filter(item =>
            uniqueClassIds.includes(item.id),
        )

        return NextResponse.json(visibleClasses)
    } catch (error) {
        if (error instanceof Error && error.message === "Forbidden") {
            return NextResponse.json(
                { error: "Forbidden" },
                { status: 403 },
            )
        }

        console.error("Class navigation error:", error)

        return NextResponse.json(
            { error: "Failed to load class navigation" },
            { status: 500 },
        )
    }
}