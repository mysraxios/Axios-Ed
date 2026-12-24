
import { NextResponse } from "next/server"
import Papa from "papaparse"
import { eq } from "drizzle-orm"
import { z } from "zod"

import { getSchoolDB } from "@/db"
import { getActiveAcademicYear } from "@/db/academic-year"
import {
    students,
    parents,
    parentStudents,
    studentEnrollments,
} from "@/db/schema"
import {
    hasPermission,
    type Role,
} from "@/auth/permissions"
import { canCreateStudent } from "@/auth/authorization"
import { getRequestSession } from "@/auth/session"

export const runtime = "nodejs"

const MAX_FILE_SIZE = 5 * 1024 * 1024
const MAX_ROWS = 5000

type CSVRow = {
    admissionNumber?: string
    firstName?: string
    middleName?: string
    lastName?: string
    dateOfBirth?: string
    gender?: string
    nationality?: string
    nationalId?: string
    photo?: string
    phone?: string
    email?: string
    address?: string
    city?: string
    parentName?: string
    parentPhone?: string
    className?: string
    notes?: string
}

const studentImportSchema = z.object({
    admissionNumber: z.string().optional(),

    firstName: z.string().trim().min(1, "First name is required."),
    middleName: z.string().trim().min(1, "Middle name is required."),
    lastName: z.string().trim().min(1, "Last name is required."),
    dateOfBirth: z.string().trim().min(1, "Date of birth is required."),
    gender: z.string().trim().min(1, "Gender is required."),
    nationality: z.string().trim().min(1, "Nationality is required."),

    nationalId: z.string().trim().optional(),
    photo: z.string().trim().optional(),

    phone: z.string().trim().min(1, "Student phone is required."),
    email: z.string().trim().optional(),

    address: z.string().trim().min(1, "Address is required."),
    city: z.string().trim().min(1, "City is required."),

    parentName: z.string().trim().min(1, "Parent name is required."),
    parentPhone: z.string().trim().min(1, "Parent phone is required."),

    className: z.string().trim().min(1, "Class name is required."),
    notes: z.string().trim().optional(),
})

type ValidRow = {
    rowNumber: number
    data: {
        admissionNumber: string | null
        firstName: string
        middleName: string
        lastName: string
        dateOfBirth: string
        gender: string
        nationality: string
        nationalId: string | null
        photo: string | null
        phone: string
        email: string | null
        address: string
        city: string
        parentName: string
        parentPhone: string
        className: string
        classId: string
        notes: string | null
    }
}

type InvalidRow = {
    rowNumber: number
    errors: string[]
    data: CSVRow
}

type ParentCacheEntry = {
    key: string
    id: string
}

function clean(value: unknown): string {
    return String(value ?? "").trim()
}

function normalize(value: string): string {
    return value
        .trim()
        .replace(/\s+/g, " ")
        .toLowerCase()
}

function createAdmissionNumber(): string {
    return `STU-${globalThis.crypto.randomUUID()
        .replace(/-/g, "")
        .slice(0, 12)
        .toUpperCase()}`
}

function jsonError(message: string, status = 400) {
    return NextResponse.json(
        {
            success: false,
            error: message,
        },
        { status },
    )
}

function createNdjsonResponse(
    stream: ReadableStream<Uint8Array>,
) {
    return new Response(stream, {
        status: 200,
        headers: {
            "Content-Type": "application/x-ndjson; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
            "X-Content-Type-Options": "nosniff",
        },
    })
}

function getDatabaseError(error: unknown): {
    message: string
    suggestion: string
} {
    const rawMessage =
        error instanceof Error
            ? error.message.toLowerCase()
            : ""

    if (
        rawMessage.includes("unique") ||
        rawMessage.includes("constraint")
    ) {
        return {
            message: "A duplicate value conflicts with an existing record.",
            suggestion:
                "Check the admission number and other unique student details. Correct the duplicate and try again.",
        }
    }

    if (
        rawMessage.includes("foreign key") ||
        rawMessage.includes("references")
    ) {
        return {
            message: "A related record could not be found.",
            suggestion:
                "The selected class or academic year may no longer exist. Validate the file again.",
        }
    }

    if (
        rawMessage.includes("not null") ||
        rawMessage.includes("cannot be null")
    ) {
        return {
            message: "A required database field is missing.",
            suggestion:
                "Check that all required student and parent fields are present in this row.",
        }
    }

    return {
        message: "The student could not be saved because of a database error.",
        suggestion:
            "Check this student's information. If the problem continues, contact the system administrator.",
    }
}

// ============================================================
// GET: CSV columns
// ============================================================

export async function GET(request: Request) {
    try {
        const session = await getRequestSession(request.headers)

        if (!session) {
            return jsonError("Unauthorized.", 401)
        }

        const role = session.user.schoolRole as Role

        if (!hasPermission(role, "students.create")) {
            return jsonError(
                "You do not have permission to import students.",
                403,
            )
        }

        return NextResponse.json({
            success: true,
            columns: [
                "admissionNumber",
                "firstName",
                "middleName",
                "lastName",
                "dateOfBirth",
                "gender",
                "nationality",
                "nationalId",
                "photo",
                "phone",
                "email",
                "address",
                "city",
                "parentName",
                "parentPhone",
                "className",
                "notes",
            ],
            optionalColumns: [
                "admissionNumber",
                "nationalId",
                "photo",
                "email",
                "notes",
            ],
        })
    } catch (error) {
        console.error("GET /api/students/import", error)

        return jsonError(
            "Failed to get import information.",
            500,
        )
    }
}

// ============================================================
// POST: validate / import
// ============================================================

export async function POST(request: Request) {
    try {
        // Authentication
        const session = await getRequestSession(request.headers)

        if (!session) {
            return jsonError("Unauthorized.", 401)
        }

        // Permission
        const user = {
            id: session.user.id,
            role: session.user.schoolRole as Role,
        }

        if (!hasPermission(user.role, "students.create")) {
            return jsonError(
                "You do not have permission to import students.",
                403,
            )
        }

        // Form data
        const formData = await request.formData()

        const file = formData.get("file")
        const mode = clean(formData.get("mode")) || "validate"
        const defaultClassName = clean(
            formData.get("defaultClassName"),
        )

        if (mode !== "validate" && mode !== "import") {
            return jsonError("Invalid import mode.")
        }

        if (!(file instanceof File)) {
            return jsonError("CSV file is required.")
        }

        if (file.size === 0) {
            return jsonError("The selected CSV file is empty.")
        }

        if (file.size > MAX_FILE_SIZE) {
            return jsonError(
                "CSV file is too large. Maximum size is 5 MB.",
            )
        }

        if (!file.name.toLowerCase().endsWith(".csv")) {
            return jsonError("Only CSV files are supported.")
        }

        // Parse CSV
        const csvText = await file.text()

        const parsed = Papa.parse<CSVRow>(csvText, {
            header: true,
            skipEmptyLines: true,
            transformHeader: (header) =>
                header.replace(/^\uFEFF/, "").trim(),
        })

        if (parsed.errors.length > 0) {
            return NextResponse.json(
                {
                    success: false,
                    error:
                        "The CSV structure could not be read. Check the file format and column headings.",
                    suggestions: [
                        "Save the file as CSV UTF-8.",
                        "Make sure the first row contains the column names.",
                        "Remove malformed rows and unmatched quotation marks.",
                    ],
                    errors: parsed.errors.map((error) => ({
                        message: error.message,
                        code: error.code,
                        row:
                            typeof error.row === "number"
                                ? error.row + 2
                                : undefined,
                    })),
                },
                { status: 400 },
            )
        }

        const rows = parsed.data

        if (rows.length === 0) {
            return jsonError(
                "The CSV file contains no student records.",
            )
        }

        if (rows.length > MAX_ROWS) {
            return jsonError(
                `The maximum number of students per file is ${MAX_ROWS}.`,
            )
        }

        // Database and academic year
        const db = await getSchoolDB()
        const academicYear = await getActiveAcademicYear()

        const classes = await db.query.schoolClases.findMany()

        const existingStudents = await db
            .select({
                admissionNumber: students.admissionNumber,
            })
            .from(students)

        const existingAdmissionNumbers = new Set(
            existingStudents.map((student) =>
                normalize(student.admissionNumber),
            ),
        )

        // Reserve all supplied admission numbers before generating
        // any new numbers. This prevents generated values from
        // colliding with values elsewhere in this CSV.
        const reservedAdmissionNumbers = new Set<string>()

        for (const row of rows) {
            const supplied = clean(row.admissionNumber)

            if (supplied) {
                reservedAdmissionNumbers.add(
                    normalize(supplied),
                )
            }
        }

        // Validation collections
        const validRows: ValidRow[] = []
        const invalidRows: InvalidRow[] = []
        const seenCsvAdmissionNumbers = new Set<string>()

        // Validate each CSV row independently
        for (let index = 0; index < rows.length; index++) {
            const csvRow = rows[index]
            const rowNumber = index + 2

            // Preserve the original admission number exactly.
            const originalAdmissionNumber =
                csvRow.admissionNumber == null
                    ? ""
                    : String(csvRow.admissionNumber)

            const admissionNumber =
                originalAdmissionNumber.trim().length > 0
                    ? originalAdmissionNumber
                    : undefined

            const raw = {
                admissionNumber,
                firstName: clean(csvRow.firstName),
                middleName: clean(csvRow.middleName),
                lastName: clean(csvRow.lastName),
                dateOfBirth: clean(csvRow.dateOfBirth),
                gender: clean(csvRow.gender),
                nationality: clean(csvRow.nationality),
                nationalId: clean(csvRow.nationalId),
                photo: clean(csvRow.photo),
                phone: clean(csvRow.phone),
                email: clean(csvRow.email),
                address: clean(csvRow.address),
                city: clean(csvRow.city),
                parentName: clean(csvRow.parentName),
                parentPhone: clean(csvRow.parentPhone),
                className:
                    clean(csvRow.className) || defaultClassName,
                notes: clean(csvRow.notes),
            }

            const validation =
                studentImportSchema.safeParse(raw)

            if (!validation.success) {
                invalidRows.push({
                    rowNumber,
                    errors: validation.error.issues.map(
                        (issue) => {
                            const field = issue.path.join(".")
                            return `${field}: ${issue.message}`
                        },
                    ),
                    data: csvRow,
                })

                continue
            }

            // Check supplied admission numbers
            if (admissionNumber !== undefined) {
                const admissionKey =
                    normalize(admissionNumber)

                if (
                    existingAdmissionNumbers.has(admissionKey)
                ) {
                    invalidRows.push({
                        rowNumber,
                        errors: [
                            `Admission number "${admissionNumber}" already exists in this school.`,
                        ],
                        data: csvRow,
                    })

                    continue
                }

                if (
                    seenCsvAdmissionNumbers.has(admissionKey)
                ) {
                    invalidRows.push({
                        rowNumber,
                        errors: [
                            `Admission number "${admissionNumber}" is duplicated inside this CSV file.`,
                        ],
                        data: csvRow,
                    })

                    continue
                }

                seenCsvAdmissionNumbers.add(admissionKey)
            }

            // Resolve class
            const classMatches = classes.filter(
                (schoolClass) =>
                    normalize(schoolClass.name) ===
                    normalize(raw.className),
            )

            if (classMatches.length === 0) {
                invalidRows.push({
                    rowNumber,
                    errors: [
                        `Class "${raw.className}" was not found. Check the class name or create the class first.`,
                    ],
                    data: csvRow,
                })

                continue
            }

            if (classMatches.length > 1) {
                invalidRows.push({
                    rowNumber,
                    errors: [
                        `Class "${raw.className}" matches more than one class. Use a unique class name.`,
                    ],
                    data: csvRow,
                })

                continue
            }

            const schoolClass = classMatches[0]

            // Preserve the existing class-head authorization check
            if (user.role === "head_of_class") {
                const allowed = await canCreateStudent(
                    user,
                    schoolClass.id,
                )

                if (!allowed) {
                    invalidRows.push({
                        rowNumber,
                        errors: [
                            `You are not allowed to add students to class "${schoolClass.name}".`,
                        ],
                        data: csvRow,
                    })

                    continue
                }
            }

            validRows.push({
                rowNumber,
                data: {
                    admissionNumber: admissionNumber ?? null,
                    firstName: raw.firstName,
                    middleName: raw.middleName,
                    lastName: raw.lastName,
                    dateOfBirth: raw.dateOfBirth,
                    gender: raw.gender,
                    nationality: raw.nationality,
                    nationalId: raw.nationalId || null,
                    photo: raw.photo || null,
                    phone: raw.phone,
                    email: raw.email || null,
                    address: raw.address,
                    city: raw.city,
                    parentName: raw.parentName,
                    parentPhone: raw.parentPhone,
                    className: schoolClass.name,
                    classId: schoolClass.id,
                    notes: raw.notes || null,
                },
            })
        }

        // ====================================================
        // Validation mode
        // ====================================================

        if (mode === "validate") {
            return NextResponse.json({
                success: validRows.length > 0,
                mode: "validate",
                totalRows: rows.length,
                validRows: validRows.length,
                invalidRows: invalidRows.length,

                validStudents: validRows.map((row) => ({
                    row: row.rowNumber,
                    admissionNumber:
                        row.data.admissionNumber ??
                        "(generated during import)",
                    name: [
                        row.data.firstName,
                        row.data.middleName,
                        row.data.lastName,
                    ].join(" "),
                    className: row.data.className,
                    parentName: row.data.parentName,
                })),

                errors: invalidRows.flatMap((row) =>
                    row.errors.map((message) => ({
                        row: row.rowNumber,
                        message,
                        suggestion:
                            "Correct this row in the CSV file, then validate the file again.",
                    })),
                ),
            })
        }

        // Do not start if there are no valid students.
        if (validRows.length === 0) {
            return NextResponse.json(
                {
                    success: false,
                    mode: "import",
                    error:
                        "No students can be imported. Every row failed validation.",
                    totalRows: rows.length,
                    importedStudents: 0,
                    failedStudents: invalidRows.length,
                    errors: invalidRows.map((row) => ({
                        row: row.rowNumber,
                        errors: row.errors,
                        suggestion:
                            "Correct the listed problems and upload the CSV file again.",
                    })),
                },
                { status: 400 },
            )
        }

        // ====================================================
        // Import stream
        // ====================================================

        const encoder = new TextEncoder()

        const stream = new ReadableStream<Uint8Array>({
            start(controller) {
                const send = (
                    event: Record<string, unknown>,
                ) => {
                    controller.enqueue(
                        encoder.encode(
                            `${JSON.stringify(event)}\n`,
                        ),
                    )
                }

                const runImport = async () => {
                    let processed = 0
                    let importedStudents = 0
                    let failedStudents = 0
                    let createdParents = 0
                    let reusedParents = 0

                    const parentCache: ParentCacheEntry[] = []

                    send({
                        type: "start",
                        totalRows: rows.length,
                        validRows: validRows.length,
                        invalidRows: invalidRows.length,
                        processed: 0,
                        importedStudents: 0,
                        failedStudents: 0,
                    })

                    // Report validation failures first.
                    for (const invalid of invalidRows) {
                        processed++
                        failedStudents++

                        send({
                            type: "row-failed",
                            row: invalid.rowNumber,
                            stage: "validation",
                            errors: invalid.errors,
                            suggestion:
                                "Correct the listed fields in the CSV file.",
                        })

                        send({
                            type: "progress",
                            processed,
                            totalRows: rows.length,
                            importedStudents,
                            failedStudents,
                            progress: Math.round(
                                (processed / rows.length) * 100,
                            ),
                            successRate: Math.round(
                                (importedStudents / rows.length) * 100,
                            ),
                        })
                    }

                    // Process every valid student independently.
                    for (const row of validRows) {
                        const data = row.data

                        try {
                            const saved = db.transaction((tx) => {
                                const parentKey =
                                    `${normalize(data.parentName)}::${normalize(data.parentPhone)}`

                                let parentId = parentCache.find(
                                    (entry) =>
                                        entry.key === parentKey,
                                )?.id

                                let createdParent = false
                                let reusedParent = false

                                // Reuse a parent already processed
                                // in this import.
                                if (parentId) {
                                    reusedParent = true
                                }

                                // Otherwise search the school database.
                                if (!parentId) {
                                    const existingParents = tx
                                        .select({
                                            id: parents.id,
                                            phone: parents.phone,
                                        })
                                        .from(parents)
                                        .where(
                                            eq(
                                                parents.name,
                                                data.parentName,
                                            ),
                                        )
                                        .all()

                                    const existingParent =
                                        existingParents.find(
                                            (parent) =>
                                                parent.phone ===
                                                data.parentPhone,
                                        )

                                    if (existingParent) {
                                        parentId =
                                            existingParent.id

                                        reusedParent = true
                                    }
                                }

                                // Create a parent only when no match exists.
                                if (!parentId) {
                                    parentId =
                                        globalThis.crypto.randomUUID()

                                    tx.insert(parents)
                                        .values({
                                            id: parentId,
                                            name: data.parentName,
                                            phone: data.parentPhone,
                                        })
                                        .run()

                                    createdParent = true
                                }

                                // Preserve supplied admission numbers.
                                // Generate one only when the CSV is blank.
                                let finalAdmissionNumber =
                                    data.admissionNumber

                                if (!finalAdmissionNumber) {
                                    finalAdmissionNumber =
                                        createAdmissionNumber()

                                    // Check both the existing database
                                    // values and all numbers reserved
                                    // by this CSV.
                                    while (
                                        existingAdmissionNumbers.has(
                                            normalize(
                                                finalAdmissionNumber,
                                            ),
                                        ) ||
                                        reservedAdmissionNumbers.has(
                                            normalize(
                                                finalAdmissionNumber,
                                            ),
                                        )
                                    ) {
                                        finalAdmissionNumber =
                                            createAdmissionNumber()
                                    }

                                    // Reserve it for the remaining rows.
                                    reservedAdmissionNumbers.add(
                                        normalize(
                                            finalAdmissionNumber,
                                        ),
                                    )
                                }

                                // Check the database inside the transaction
                                // as an additional collision safeguard.
                                const admissionExists = tx
                                    .select({
                                        id: students.id,
                                    })
                                    .from(students)
                                    .where(
                                        eq(
                                            students.admissionNumber,
                                            finalAdmissionNumber,
                                        ),
                                    )
                                    .get()

                                if (admissionExists) {
                                    throw new Error(
                                        "Admission number conflict.",
                                    )
                                }

                                const studentId =
                                    globalThis.crypto.randomUUID()

                                const now =
                                    new Date().toISOString()

                                tx.insert(students)
                                    .values({
                                        id: studentId,
                                        admissionNumber:
                                            finalAdmissionNumber,
                                        firstName: data.firstName,
                                        middleName: data.middleName,
                                        lastName: data.lastName,
                                        dateOfBirth:
                                            data.dateOfBirth,
                                        gender: data.gender,
                                        nationality: data.nationality,
                                        nationalId: data.nationalId,
                                        photo: data.photo,
                                        phone: data.phone,
                                        email: data.email,
                                        address: data.address,
                                        city: data.city,
                                        status: "active",
                                        notes: data.notes,
                                        createdAt: now,
                                        updatedAt: now,
                                    })
                                    .run()

                                tx.insert(studentEnrollments)
                                    .values({
                                        id: globalThis.crypto.randomUUID(),
                                        studentId,
                                        academicYearId:
                                            academicYear.id,
                                        classId: data.classId,
                                    })
                                    .run()

                                tx.insert(parentStudents)
                                    .values({
                                        id: globalThis.crypto.randomUUID(),
                                        parentId,
                                        studentId,
                                    })
                                    .run()

                                return {
                                    parentId,
                                    createdParent,
                                    reusedParent,
                                    admissionNumber:
                                        finalAdmissionNumber,
                                }
                            })

                            // Update caches only after the transaction
                            // has successfully committed.
                            const parentKey =
                                `${normalize(data.parentName)}::${normalize(data.parentPhone)}`

                            if (
                                !parentCache.some(
                                    (entry) =>
                                        entry.key === parentKey,
                                )
                            ) {
                                parentCache.push({
                                    key: parentKey,
                                    id: saved.parentId,
                                })
                            }

                            existingAdmissionNumbers.add(
                                normalize(
                                    saved.admissionNumber,
                                ),
                            )

                            importedStudents++

                            if (saved.createdParent) {
                                createdParents++
                            }

                            if (saved.reusedParent) {
                                reusedParents++
                            }

                            processed++

                            send({
                                type: "row-success",
                                row: row.rowNumber,
                                name: [
                                    data.firstName,
                                    data.middleName,
                                    data.lastName,
                                ].join(" "),
                                admissionNumber:
                                    saved.admissionNumber,
                                className: data.className,
                            })
                        } catch (error) {
                            failedStudents++
                            processed++

                            console.error(
                                `CSV import failed at row ${row.rowNumber}`,
                                error,
                            )

                            const databaseError =
                                getDatabaseError(error)

                            send({
                                type: "row-failed",
                                row: row.rowNumber,
                                stage: "database",
                                errors: [
                                    databaseError.message,
                                ],
                                suggestion:
                                    databaseError.suggestion,
                            })
                        }

                        send({
                            type: "progress",
                            processed,
                            totalRows: rows.length,
                            importedStudents,
                            failedStudents,
                            progress: Math.round(
                                (processed / rows.length) * 100,
                            ),
                            successRate: Math.round(
                                (importedStudents / rows.length) * 100,
                            ),
                        })
                    }

                    // Final result
                    send({
                        type: "complete",
                        success: failedStudents === 0,
                        mode: "import",
                        academicYear: {
                            id: academicYear.id,
                            name: academicYear.name,
                        },
                        totalRows: rows.length,
                        processed,
                        importedStudents,
                        failedStudents,
                        createdParents,
                        reusedParents,
                        successRate: Math.round(
                            (importedStudents / rows.length) * 100,
                        ),
                        failureRate: Math.round(
                            (failedStudents / rows.length) * 100,
                        ),
                    })

                    controller.close()
                }

                runImport().catch((error) => {
                    console.error(
                        "CSV import stream failed",
                        error,
                    )

                    try {
                        send({
                            type: "fatal",
                            error:
                                "The import process was interrupted. Check the students list before attempting another import.",
                        })

                        controller.close()
                    } catch {
                        // The client may have disconnected.
                    }
                })
            },
        })

        return createNdjsonResponse(stream)
    } catch (error) {
        console.error(
            "POST /api/students/import",
            error,
        )

        if (error instanceof Error) {
            const message = error.message.toLowerCase()

            if (
                message.includes("unique") &&
                message.includes("admission")
            ) {
                return NextResponse.json(
                    {
                        success: false,
                        error:
                            "An admission number already exists. Validate the CSV again.",
                        suggestion:
                            "Remove or correct the duplicate admission number.",
                    },
                    { status: 409 },
                )
            }
        }

        return jsonError(
            "Failed to prepare the student import. No import was started.",
            500,
        )
    }
}
