import { NextResponse } from "next/server"

import { requireApiPermission, ApiAuthorizationError } from "@/auth/api-authorization"
import { getSchoolDB } from "@/db"


export async function GET(request: Request) {

  try {
    const session = await requireApiPermission(
        request,
        "results.read",
    )

    // SECURITY SA-02: this endpoint returns every enrollment (with full student records) in the
    // school. Parents and students hold results.read but must never see other students' data.
    // No UI code calls this endpoint.
    if (
        session.user.schoolRole === "parent" ||
        session.user.schoolRole === "student"
    ) {
        return NextResponse.json(
            { error: "Forbidden" },
            { status: 403 },
        )
    }

    const db =
        await getSchoolDB()

    const enrollments =
        await db.query.studentEnrollments.findMany({
            with: {
                student: true,
                class: true,
            },
        })

    return NextResponse.json(
        enrollments,
    )
  } catch (error) {
    if (error instanceof ApiAuthorizationError) {
        return NextResponse.json({ error: error.message }, { status: error.status })
    }
    throw error
  }
}
