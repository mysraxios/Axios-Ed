import { redirect } from "next/navigation";
import { requireSession } from "@/auth/session";
import { getSchoolDB, getActiveAcademicYear } from "@/db";
import {
 
} from "@/db/schema";
import { getStudentFullName } from "@/lib/student-name"
import { loadPortalAttendance } from "@/lib/attendance/portal"
import { emptyCounts } from "@/lib/attendance/types"
export default async function ParentPortal() {
  const session = await requireSession();
  if (session.user.schoolRole !== "parent") redirect("/");
  const db = await getSchoolDB();
  const year = await getActiveAcademicYear();

const parent =
    await db.query.parents.findFirst({
        where: (p, { eq }) =>
            eq(
                p.userId,
                session.user.id,
            ),
    })

const links =
    parent
        ? await db.query.parentStudents.findMany({
            where: (p, { eq }) =>
                eq(
                    p.parentId,
                    parent.id,
                ),
            with: {
                student: true,
            },
        })
        : []



  const children = await Promise.all(
    links.map(async (l) => {
      const enrollment = await db.query.studentEnrollments.findFirst({
        where: (e, { and, eq }) =>
          and(eq(e.studentId, l.studentId), eq(e.academicYearId, year.id)),
        orderBy: (e, { desc }) => desc(e.academicYearId),
        with: { class: true },
      });
      const gs = enrollment
        ? await db.query.grades.findMany({
            where: (g, { eq }) => eq(g.studentEnrollmentId, enrollment.id),
          })
        : [];
      // Daily register and class attendance are loaded and shown separately.
      const at = enrollment
        ? await loadPortalAttendance(db, enrollment.id)
        : { daily: emptyCounts(), classBySubject: emptyCounts() };
      return {
        ...l.student,
        enrollment,
        grades: gs,
        dailyAttendance: at.daily,
        classAttendance: at.classBySubject,
      };
    }),
  );
  return (
    <main className="min-h-screen bg-gray-100 p-4 sm:p-8">
      <div className="mx-auto min-w-0 max-w-5xl">
        <h1 className="break-words text-2xl font-bold sm:text-3xl">Parent Portal</h1>
        <p className="mt-2 break-words text-gray-600">
          Monitor your children’s attendance and academic progress.
        </p>
        <div className="mt-6 space-y-5">
          {children.map((c) => (
            <section key={c.id} className="min-w-0 rounded-lg border bg-white p-4 sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
                <div className="min-w-0">
<h2 className="break-words text-lg font-semibold sm:text-xl">
  {getStudentFullName(c)}
</h2>                  <p className="text-gray-500">
                    {c.enrollment?.class.name ?? "No active enrollment"}
                  </p>
                </div>
                <div className="sm:text-right">
                  <div className="font-semibold">{c.grades.length} grades</div>
                  <div className="break-words text-sm text-gray-500">
                    {c.dailyAttendance.total} daily · {c.classAttendance.total} class attendance records
                  </div>
                </div>
              </div>
              <div className="mt-4 rounded border p-3">
                Grades
                <br />
                <strong>{c.grades.length}</strong>
              </div>

              <AttendanceCounts
                title="Daily attendance (school day)"
                counts={c.dailyAttendance}
              />
              <AttendanceCounts
                title="Class attendance (by subject)"
                counts={c.classAttendance}
              />
            </section>
          ))}
          {children.length === 0 && (
            <div className="rounded-lg border bg-white p-6 text-gray-500">
              No children are linked to this account yet.
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

function AttendanceCounts({
  title,
  counts,
}: {
  title: string;
  counts: { total: number; present: number; absent: number; late: number; excused: number };
}) {
  return (
    <div className="mt-4">
      <h3 className="text-sm font-semibold text-gray-700">{title}</h3>
      <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded border p-3">
          Present
          <br />
          <strong>{counts.present}</strong>
        </div>
        <div className="rounded border p-3">
          Absent
          <br />
          <strong>{counts.absent}</strong>
        </div>
        <div className="rounded border p-3">
          Late
          <br />
          <strong>{counts.late}</strong>
        </div>
        <div className="rounded border p-3">
          Excused
          <br />
          <strong>{counts.excused}</strong>
        </div>
      </div>
    </div>
  );
}
