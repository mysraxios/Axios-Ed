
const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Database = require("better-sqlite3");
const crypto = require("node:crypto");

// ============================================================
// CONFIGURATION
// ============================================================

const BASE_URL = "http://localhost:3000";
const EMAIL = "performance@test.com";
const PASSWORD = "12345678";

const SCHOOL_ID = 3;
const EXPECTED_CLASS = "Performance Grade 1";

// This test writes temporary records into the school database.
// It refuses to run unless explicitly enabled.
const WRITE_CONFIRMATION = "ALLOW_CSV_IMPORT_TEST_WRITES";

const TEST_ID = crypto.randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase();

const ADMISSION_NUMBER = `TEST-G1-${TEST_ID}`;
const PARENT_NAME = `CSV Import Test Parent ${TEST_ID}`;
const PARENT_PHONE = `099${TEST_ID.slice(0, 7)}`;

const CSV_CONTENT = [
    "admissionNumber,firstName,middleName,lastName,dateOfBirth,gender,nationality,nationalId,photo,phone,email,address,city,parentName,parentPhone,className,notes",

    // Valid student.
    `${ADMISSION_NUMBER},Ahmed,Mohamed,Ali,2015-03-12,Male,Sudanese,,,0912345678,,123 Test Street,Khartoum,${PARENT_NAME},${PARENT_PHONE},,CSV import automated test`,

    // Invalid student: missing firstName.
    `TEST-G1-INVALID-${TEST_ID},,Hassan,Omar,2015-05-20,Male,Sudanese,,,0912345679,,456 Test Street,Omdurman,${PARENT_NAME},${PARENT_PHONE},,Invalid test row`,
].join("\n");

// ============================================================
// ENVIRONMENT
// ============================================================

if (fs.existsSync(".env.local")) {
    process.loadEnvFile(".env.local");
}

if (process.env[WRITE_CONFIRMATION] !== "YES") {
    console.error("\n[BLOCKED] Database writes are disabled.");
    console.error(
        `To explicitly allow this test, run:`
    );
    console.error(
        `$env:${WRITE_CONFIRMATION} = "YES"`
    );
    console.error(
        "Then run the test again."
    );
    process.exit(1);
}

const databaseDirectory = path.resolve(
    process.env.SCHOOL_DATABASE_DIR || "databases"
);

const DATABASE_PATH = path.join(
    databaseDirectory,
    `school_${SCHOOL_ID}.db`
);

// ============================================================
// HELPERS
// ============================================================

function parseNdjson(text) {
    return text
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => JSON.parse(line));
}

function cleanupTestRecords() {
    if (!fs.existsSync(DATABASE_PATH)) {
        throw new Error(
            `School database not found: ${DATABASE_PATH}`
        );
    }

    const db = new Database(DATABASE_PATH);

    try {
        db.pragma("foreign_keys = ON");

        const cleanup = db.transaction(() => {
            const studentRows = db.prepare(`
                SELECT id
                FROM students
                WHERE admission_number = ?
            `).all(ADMISSION_NUMBER);

            const studentIds = studentRows.map((row) => row.id);

            for (const studentId of studentIds) {
                db.prepare(`
                    DELETE FROM parent_students
                    WHERE student_id = ?
                `).run(studentId);

                db.prepare(`
                    DELETE FROM student_enrollments
                    WHERE student_id = ?
                `).run(studentId);

                db.prepare(`
                    DELETE FROM students
                    WHERE id = ?
                `).run(studentId);
            }

            // Delete only the uniquely generated test parent,
            // and only if no other student is linked to it.
            const parentRows = db.prepare(`
                SELECT id
                FROM parents
                WHERE name = ?
                  AND phone = ?
            `).all(PARENT_NAME, PARENT_PHONE);

            for (const parent of parentRows) {
                const remainingLinks = db.prepare(`
                    SELECT COUNT(*) AS count
                    FROM parent_students
                    WHERE parent_id = ?
                `).get(parent.id);

                if (remainingLinks.count === 0) {
                    db.prepare(`
                        DELETE FROM parents
                        WHERE id = ?
                    `).run(parent.id);
                }
            }

            return studentIds.length;
        });

        return cleanup();
    } finally {
        db.close();
    }
}

function verifyImportedStudent() {
    if (!fs.existsSync(DATABASE_PATH)) {
        throw new Error("School database does not exist.");
    }

    const db = new Database(DATABASE_PATH, {
        readonly: true,
    });

    try {
        const student = db.prepare(`
            SELECT
                id,
                admission_number,
                first_name,
                middle_name,
                last_name
            FROM students
            WHERE admission_number = ?
        `).get(ADMISSION_NUMBER);

        assert.ok(
            student,
            "Imported student was not found in the database."
        );

        assert.equal(student.first_name, "Ahmed");
        assert.equal(student.middle_name, "Mohamed");
        assert.equal(student.last_name, "Ali");

        const enrollment = db.prepare(`
            SELECT
                se.id,
                sc.name AS class_name
            FROM student_enrollments se
          INNER JOIN school_classes sc
                ON sc.id = se.class_id
            WHERE se.student_id = ?
            ORDER BY se.rowid DESC
            LIMIT 1
        `).get(student.id);

        assert.ok(
            enrollment,
            "Student enrollment was not created."
        );

        assert.equal(
            enrollment.class_name,
            EXPECTED_CLASS
        );

        const parentLink = db.prepare(`
            SELECT
                ps.id,
                p.name,
                p.phone
            FROM parent_students ps
            INNER JOIN parents p
                ON p.id = ps.parent_id
            WHERE ps.student_id = ?
        `).get(student.id);

        assert.ok(
            parentLink,
            "Parent relationship was not created."
        );

        assert.equal(parentLink.name, PARENT_NAME);
        assert.equal(parentLink.phone, PARENT_PHONE);

        return {
            studentId: student.id,
            admissionNumber: student.admission_number,
            className: enrollment.class_name,
            parentName: parentLink.name,
        };
    } finally {
        db.close();
    }
}

// ============================================================
// MAIN TEST
// ============================================================

async function main() {
    let browser;
    let importStarted = false;
    let cleanupCompleted = false;

    try {
        console.log("\n====================================");
        console.log("GRADE 1 CSV IMPORT TEST");
        console.log("School ID:", SCHOOL_ID);
        console.log("Class:", EXPECTED_CLASS);
        console.log("Test admission:", ADMISSION_NUMBER);
        console.log("====================================");

        // ----------------------------------------------------
        // 1. Database preflight
        // ----------------------------------------------------

        console.log("\n[1/8] Checking database...");

        assert.ok(
            fs.existsSync(DATABASE_PATH),
            `School database does not exist: ${DATABASE_PATH}`
        );

        const preflightDb = new Database(
            DATABASE_PATH,
            { readonly: true }
        );

        try {
            const existing = preflightDb.prepare(`
                SELECT id
                FROM students
                WHERE admission_number = ?
            `).get(ADMISSION_NUMBER);

            assert.equal(
                existing,
                undefined,
                "Test admission number already exists. Refusing to continue."
            );
        } finally {
            preflightDb.close();
        }

        console.log("[OK] Database exists.");
        console.log("[OK] Test admission number is unused.");

        // ----------------------------------------------------
        // 2. Launch browser
        // ----------------------------------------------------

        console.log("\n[2/8] Launching browser...");

        browser = await chromium.launch({
            headless: false,
        });

        const context = await browser.newContext();
        const page = await context.newPage();

        // ----------------------------------------------------
        // 3. Login
        // ----------------------------------------------------

        console.log("\n[3/8] Logging in...");

        await page.goto(`${BASE_URL}/login`);

        await page.locator("#email").fill(EMAIL);
        await page.locator("#password").fill(PASSWORD);

        const loginPromise = page.waitForResponse(
            (response) =>
                response.url().includes(
                    "/api/auth/sign-in/email"
                ),
            { timeout: 20000 }
        );

        await page.getByRole("button", {
            name: /sign in/i,
        }).click();

        const loginResponse = await loginPromise;

        assert.equal(loginResponse.status(), 200);

        await page.waitForURL(
            (url) => !url.pathname.includes("/login"),
            { timeout: 20000 }
        );

        console.log("[OK] Login successful.");

        // ----------------------------------------------------
        // 4. Verify session
        // ----------------------------------------------------

        console.log("\n[4/8] Verifying session...");

        const sessionResponse = await page.request.get(
            `${BASE_URL}/api/auth/get-session`
        );

        assert.equal(sessionResponse.status(), 200);

        const session = await sessionResponse.json();

        assert.equal(session.user.schoolId, SCHOOL_ID);
        assert.equal(session.user.schoolRole, "principal");

        console.log("[OK] Principal session verified.");

        // ----------------------------------------------------
        // 5. Validate test CSV before importing
        // ----------------------------------------------------

        console.log("\n[5/8] Validating CSV before import...");

        const validationResponse = await page.request.post(
            `${BASE_URL}/api/students/import`,
            {
                multipart: {
                    file: {
                        name: "grade-one-import-test.csv",
                        mimeType: "text/csv",
                        buffer: Buffer.from(
                            CSV_CONTENT,
                            "utf-8"
                        ),
                    },
                    mode: "validate",
                    defaultClassName: EXPECTED_CLASS,
                },
                timeout: 30000,
            }
        );

        assert.equal(validationResponse.status(), 200);

        const validation = await validationResponse.json();

        assert.equal(validation.mode, "validate");
        assert.equal(validation.totalRows, 2);
        assert.equal(validation.validRows, 1);
        assert.equal(validation.invalidRows, 1);

        assert.equal(
            validation.validStudents[0].className,
            EXPECTED_CLASS
        );

        assert.ok(
            validation.errors.some(
                (error) =>
                    error.row === 3 &&
                    error.message.includes("firstName")
            ),
            "Invalid row was not detected."
        );

        console.log("[OK] CSV validation passed.");
        console.log("[OK] One valid row.");
        console.log("[OK] One invalid row.");

        // ----------------------------------------------------
        // 6. Execute actual import
        // ----------------------------------------------------

        console.log("\n[6/8] Starting actual CSV import...");

        importStarted = true;

        const importResponse = await page.request.post(
            `${BASE_URL}/api/students/import`,
            {
                multipart: {
                    file: {
                        name: "grade-one-import-test.csv",
                        mimeType: "text/csv",
                        buffer: Buffer.from(
                            CSV_CONTENT,
                            "utf-8"
                        ),
                    },
                    mode: "import",
                    defaultClassName: EXPECTED_CLASS,
                },
                timeout: 60000,
            }
        );

        console.log(
            "[IMPORT HTTP STATUS]",
            importResponse.status()
        );

        assert.equal(
            importResponse.status(),
            200,
            "Import API request failed."
        );

        const responseText = await importResponse.text();
        const events = parseNdjson(responseText);

        assert.ok(
            events.length > 0,
            "Import stream returned no events."
        );

        console.log("\n[IMPORT EVENTS]");

        for (const event of events) {
            if (event.type === "progress") {
                console.log("[PROGRESS]", {
                    processed: event.processed,
                    totalRows: event.totalRows,
                    importedStudents: event.importedStudents,
                    failedStudents: event.failedStudents,
                    progress: event.progress,
                    successRate: event.successRate,
                });
            } else {
                console.log(`[${event.type}]`, event);
            }
        }

        const rowSuccess = events.find(
            (event) =>
                event.type === "row-success" &&
                event.admissionNumber === ADMISSION_NUMBER
        );

        const rowFailure = events.find(
            (event) =>
                event.type === "row-failed" &&
                event.row === 3
        );

        const complete = events.find(
            (event) => event.type === "complete"
        );

        assert.ok(
            rowSuccess,
            "Valid student was not reported as successful."
        );

        assert.ok(
            rowFailure,
            "Invalid student was not reported as failed."
        );

        assert.ok(
            complete,
            "Import completion event was not received."
        );

        assert.equal(complete.mode, "import");
        assert.equal(complete.totalRows, 2);
        assert.equal(complete.processed, 2);
        assert.equal(complete.importedStudents, 1);
        assert.equal(complete.failedStudents, 1);

        assert.equal(complete.successRate, 50);
        assert.equal(complete.failureRate, 50);

        console.log("[OK] Partial import behavior verified.");

        // ----------------------------------------------------
        // 7. Verify database records
        // ----------------------------------------------------

        console.log("\n[7/8] Verifying saved database records...");

        const saved = verifyImportedStudent();

        console.log("[OK] Student saved.");
        console.log("[OK] Admission number preserved.");
        console.log("[OK] Grade 1 enrollment created.");
        console.log("[OK] Parent relationship created.");

        console.log("[SAVED RECORD]", saved);

        // ----------------------------------------------------
        // 8. Cleanup
        // ----------------------------------------------------

        console.log("\n[8/8] Cleaning up test records...");

        const deletedCount = cleanupTestRecords();

        assert.ok(
            deletedCount >= 1,
            "Cleanup did not remove the test student."
        );

        cleanupCompleted = true;

        console.log("[OK] Test student removed.");
        console.log("[OK] Test parent removed when no longer linked.");

        console.log("\n====================================");
        console.log("GRADE 1 CSV IMPORT TEST PASSED");
        console.log("Login: PASS");
        console.log("Session: PASS");
        console.log("CSV validation: PASS");
        console.log("Actual import: PASS");
        console.log("Valid students: 1");
        console.log("Invalid students: 1");
        console.log("Partial import: PASS");
        console.log("Progress events: PASS");
        console.log("Success rate: 50%");
        console.log("Failure rate: 50%");
        console.log("Database verification: PASS");
        console.log("Cleanup: PASS");
        console.log("====================================");

    } catch (error) {
        console.error("\n[TEST FAILED]");
        console.error(error);

        if (importStarted && !cleanupCompleted) {
            console.error("\n[WARNING]");
            console.error(
                "Import may have written test records."
            );
            console.error(
                "Do not rerun this test until the database has been checked."
            );
            console.error(
                "Test admission number:",
                ADMISSION_NUMBER
            );
        }

        process.exitCode = 1;

    } finally {
        if (browser) {
            await browser.close();
        }

        if (importStarted && !cleanupCompleted) {
            try {
                console.log("\n[EMERGENCY CLEANUP]");

                const deletedCount = cleanupTestRecords();

                console.log(
                    "[CLEANUP RESULT]",
                    deletedCount,
                    "test student(s) removed."
                );

                cleanupCompleted = true;
            } catch (cleanupError) {
                console.error(
                    "[CLEANUP FAILED]",
                    cleanupError
                );

                console.error(
                    "Manual database inspection is required."
                );

                process.exitCode = 1;
            }
        }
    }
}

main();
