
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

const WRITE_CONFIRMATION = "ALLOW_CSV_IMPORT_TEST_WRITES";

// Observation timer: 500ms
const PROGRESS_OBSERVATION_INTERVAL = 500;

// Maximum time to wait for import completion.
const IMPORT_TIMEOUT = 60000;

const TEST_ID = crypto.randomUUID()
    .replace(/-/g, "")
    .slice(0, 10)
    .toUpperCase();

const PHONE_SUFFIX = String(
    crypto.randomInt(1000000, 9999999)
);

const ADMISSION_NUMBER = `TEST-G1-UI-${TEST_ID}`;
const PARENT_NAME = `UI Test Parent ${TEST_ID}`;
const PARENT_PHONE = `098${PHONE_SUFFIX}`;

const CSV_CONTENT = [
    "admissionNumber,firstName,middleName,lastName,dateOfBirth,gender,nationality,nationalId,photo,phone,email,address,city,parentName,parentPhone,className,notes",

    `${ADMISSION_NUMBER},Ahmed,Mohamed,Ali,2015-03-12,Male,Sudanese,,,0912345678,,123 Test Street,Khartoum,${PARENT_NAME},${PARENT_PHONE},,UI test`,

    `TEST-G1-INVALID-${TEST_ID},,Hassan,Omar,2015-05-20,Male,Sudanese,,,0912345679,,456 Test Street,Omdurman,${PARENT_NAME},${PARENT_PHONE},,Invalid UI test`,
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
        `$env:${WRITE_CONFIRMATION} = "YES"`
    );
    process.exit(1);
}

const DATABASE_DIRECTORY = path.resolve(
    process.env.SCHOOL_DATABASE_DIR || "databases"
);

const DATABASE_PATH = path.join(
    DATABASE_DIRECTORY,
    `school_${SCHOOL_ID}.db`
);

// ============================================================
// DATABASE HELPERS
// ============================================================

function openDatabase(readonly = false) {
    if (!fs.existsSync(DATABASE_PATH)) {
        throw new Error(
            `School database not found: ${DATABASE_PATH}`
        );
    }

    return new Database(DATABASE_PATH, { readonly });
}

function verifyDatabaseRecords() {
    const db = openDatabase(true);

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
            "Imported student was not found."
        );

        assert.equal(student.first_name, "Ahmed");
        assert.equal(student.middle_name, "Mohamed");
        assert.equal(student.last_name, "Ali");
        assert.equal(
            student.admission_number,
            ADMISSION_NUMBER
        );

        const enrollment = db.prepare(`
            SELECT
                se.id,
                sc.name AS class_name
            FROM student_enrollments se
            INNER JOIN school_classes sc
                ON sc.id = se.class_id
            WHERE se.student_id = ?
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

        const parent = db.prepare(`
            SELECT
                p.id,
                p.name,
                p.phone
            FROM parent_students ps
            INNER JOIN parents p
                ON p.id = ps.parent_id
            WHERE ps.student_id = ?
        `).get(student.id);

        assert.ok(
            parent,
            "Parent relationship was not created."
        );

        assert.equal(parent.name, PARENT_NAME);
        assert.equal(parent.phone, PARENT_PHONE);

        return {
            studentId: student.id,
            admissionNumber: student.admission_number,
            className: enrollment.class_name,
            parentName: parent.name,
        };
    } finally {
        db.close();
    }
}

function cleanupTestRecords() {
    const db = openDatabase();

    try {
        db.pragma("foreign_keys = ON");

        return db.transaction(() => {
            const students = db.prepare(`
                SELECT id
                FROM students
                WHERE admission_number = ?
            `).all(ADMISSION_NUMBER);

            let deletedStudents = 0;

            for (const student of students) {
                db.prepare(`
                    DELETE FROM parent_students
                    WHERE student_id = ?
                `).run(student.id);

                db.prepare(`
                    DELETE FROM student_enrollments
                    WHERE student_id = ?
                `).run(student.id);

                db.prepare(`
                    DELETE FROM students
                    WHERE id = ?
                `).run(student.id);

                deletedStudents++;
            }

            const parents = db.prepare(`
                SELECT id
                FROM parents
                WHERE name = ?
                  AND phone = ?
            `).all(PARENT_NAME, PARENT_PHONE);

            let deletedParents = 0;

            for (const parent of parents) {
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

                    deletedParents++;
                }
            }

            return {
                deletedStudents,
                deletedParents,
            };
        })();
    } finally {
        db.close();
    }
}

// ============================================================
// PLAYWRIGHT HELPERS
// ============================================================

async function waitForImportReport(modal) {
    await modal.getByText("Import report", {
        exact: false,
    }).waitFor({
        state: "visible",
        timeout: IMPORT_TIMEOUT,
    });
}

async function startProgressObserver(page) {
    await page.evaluate(() => {
        window.__csvProgressValues = [];
        window.__csvProgressObserver = null;

        const recordProgress = () => {
            const progressBars = document.querySelectorAll(
                '[role="progressbar"]'
            );

            for (const progressBar of progressBars) {
                const rawValue = progressBar.getAttribute(
                    "aria-valuenow"
                );

                if (rawValue === null) {
                    continue;
                }

                const value = Number(rawValue);

                if (
                    !Number.isFinite(value) ||
                    value < 0 ||
                    value > 100
                ) {
                    continue;
                }

                const values = window.__csvProgressValues;

                if (values[values.length - 1] !== value) {
                    values.push(value);
                }
            }
        };

        const observer = new MutationObserver(recordProgress);

        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["aria-valuenow"],
        });

        window.__csvProgressObserver = observer;

        recordProgress();
    });
}

async function sampleProgress(page) {
    const values = await page.evaluate(() => {
        const bars = document.querySelectorAll(
            '[role="progressbar"]'
        );

        return Array.from(bars)
            .map(bar => Number(
                bar.getAttribute("aria-valuenow")
            ))
            .filter(value =>
                Number.isFinite(value) &&
                value >= 0 &&
                value <= 100
            );
    });

    return values;
}

async function monitorProgress(page, duration = 3000) {
    const startedAt = Date.now();
    const observedValues = new Set();

    console.log("\n[PROGRESS MONITOR]");
    console.log(
        `Sampling interval: ${PROGRESS_OBSERVATION_INTERVAL}ms`
    );

    while (Date.now() - startedAt < duration) {
        const values = await sampleProgress(page);

        for (const value of values) {
            if (!observedValues.has(value)) {
                observedValues.add(value);
                console.log(`[PROGRESS] ${value}%`);
            }
        }

        await page.waitForTimeout(
            PROGRESS_OBSERVATION_INTERVAL
        );
    }

    return [...observedValues];
}

async function stopProgressObserver(page) {
    return page.evaluate(() => {
        window.__csvProgressObserver?.disconnect();

        return window.__csvProgressValues ?? [];
    });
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
        console.log("GRADE 1 CSV UI TEST");
        console.log("School ID:", SCHOOL_ID);
        console.log("Admission:", ADMISSION_NUMBER);
        console.log("Progress interval:", PROGRESS_OBSERVATION_INTERVAL);
        console.log("====================================");

        // ----------------------------------------------------
        // 1. Database preflight
        // ----------------------------------------------------

        console.log("\n[1/9] Checking database...");

        const db = openDatabase(true);

        try {
            const existing = db.prepare(`
                SELECT id
                FROM students
                WHERE admission_number = ?
            `).get(ADMISSION_NUMBER);

            assert.equal(
                existing,
                undefined,
                "Test admission number already exists."
            );
        } finally {
            db.close();
        }

        console.log("[OK] Database ready.");
        console.log("[OK] Unique admission number confirmed.");

        // ----------------------------------------------------
        // 2. Launch browser
        // ----------------------------------------------------

        console.log("\n[2/9] Launching browser...");

        browser = await chromium.launch({
            headless: false,
            slowMo: 100,
        });

        const context = await browser.newContext();
        const page = await context.newPage();

        // ----------------------------------------------------
        // 3. Login
        // ----------------------------------------------------

        console.log("\n[3/9] Logging in...");

        await page.goto(`${BASE_URL}/login`);

        await page.locator("#email").fill(EMAIL);
        await page.locator("#password").fill(PASSWORD);

        const loginPromise = page.waitForResponse(
            response =>
                response.url().includes(
                    "/api/auth/sign-in/email"
                ),
            { timeout: 20000 }
        );

        await page.getByRole("button", {
            name: /sign in/i,
        }).click();

        const loginResponse = await loginPromise;

        assert.equal(
            loginResponse.status(),
            200,
            "Login request failed."
        );

        await page.waitForURL(
            url => !url.pathname.includes("/login"),
            { timeout: 20000 }
        );

        console.log("[OK] Login successful.");

        // ----------------------------------------------------
        // 4. Verify session
        // ----------------------------------------------------

        console.log("\n[4/9] Verifying session...");

        const sessionResponse = await page.request.get(
            `${BASE_URL}/api/auth/get-session`
        );

        assert.equal(sessionResponse.status(), 200);

        const session = await sessionResponse.json();

        assert.equal(session.user.schoolId, SCHOOL_ID);
        assert.equal(session.user.schoolRole, "principal");

        console.log("[OK] Principal session verified.");

        // ----------------------------------------------------
        // 5. Open Students and Grade 1 modal
        // ----------------------------------------------------

        console.log("\n[5/9] Opening Grade 1 CSV modal...");

        const studentsResponse = await page.goto(
            `${BASE_URL}/students`
        );

        assert.equal(studentsResponse.status(), 200);

        await page.locator("h1").filter({
            hasText: /students/i,
        }).waitFor({
            state: "visible",
        });

        const gradeOneButton = page.getByRole("button", {
            name: /grade 1 csv|ملف csv للصف الأول|csv première année/i,
        });

        await gradeOneButton.click();

        const modalHeading = page.locator("h2").filter({
            hasText: /grade 1 student admission|قبول طلاب الصف الأول|admission des élèves de première année/i,
        });

        await modalHeading.waitFor({
            state: "visible",
        });

        const modal = page.locator("div.fixed.inset-0").filter({
            has: modalHeading,
        });

        assert.equal(await modal.count(), 1);

        await modal.locator("header p").filter({
            hasText: EXPECTED_CLASS,
        }).waitFor({
            state: "visible",
        });

        console.log("[OK] Grade 1 modal opened.");
        console.log("[OK] Default class displayed.");

        // ----------------------------------------------------
        // 6. Test help and select CSV
        // ----------------------------------------------------

        console.log("\n[6/9] Testing help and file selection...");

        await modal.getByRole("button", {
            name: /csv import guide/i,
        }).click();

        await modal.getByText("Optional columns", {
            exact: true,
        }).waitFor({
            state: "visible",
        });

        await modal.getByText("admissionNumber", {
            exact: true,
        }).waitFor({
            state: "visible",
        });

        console.log("[OK] CSV help opened.");
        console.log("[OK] Required and optional columns displayed.");

        const fileInput = modal.locator(
            'input[type="file"][accept*=".csv"]'
        );

        await fileInput.setInputFiles({
            name: "grade-one-ui-test.csv",
            mimeType: "text/csv",
            buffer: Buffer.from(CSV_CONTENT, "utf-8"),
        });

        await modal.getByText(
            "grade-one-ui-test.csv",
            { exact: true }
        ).waitFor({
            state: "visible",
        });

        console.log("[OK] CSV file selected.");

        // ----------------------------------------------------
        // 7. Validate and inspect preview
        // ----------------------------------------------------

        console.log(
            "\n[7/9] Validating CSV and checking preview..."
        );

        const validationResponsePromise = page.waitForResponse(
            response =>
                response.url().includes("/api/students/import") &&
                response.request().method() === "POST",
            { timeout: 30000 }
        );

        await modal.getByRole("button", {
            name: /validate csv/i,
        }).click();

        const validationResponse =
            await validationResponsePromise;

        assert.equal(validationResponse.status(), 200);

        const validation = await validationResponse.json();

        assert.equal(validation.mode, "validate");
        assert.equal(validation.totalRows, 2);
        assert.equal(validation.validRows, 1);
        assert.equal(validation.invalidRows, 1);

        await modal.getByText("Validation report", {
            exact: true,
        }).waitFor({
            state: "visible",
        });

        await modal.getByText(
            "Some records have errors. They will be excluded while valid records are imported.",
            { exact: true }
        ).waitFor({
            state: "visible",
        });

        await modal.getByText("Ahmed Mohamed Ali", {
            exact: true,
        }).waitFor({
            state: "visible",
        });

        await modal.getByText(
            /firstName: First name is required/i
        ).waitFor({
            state: "visible",
        });

        const importButton = modal.getByRole("button", {
            name: "Import (1)",
        });

        assert.equal(
            await importButton.isEnabled(),
            true
        );

        console.log("[OK] Validation report displayed.");
        console.log("[OK] Valid student displayed.");
        console.log("[OK] Invalid row and reason displayed.");
        console.log("[OK] Partial import is available.");

        // ----------------------------------------------------
        // 8. Actual UI import
        // ----------------------------------------------------

        console.log(
            "\n[8/9] Executing import through the UI..."
        );

        const importResponsePromise = page.waitForResponse(
            response =>
                response.url().includes("/api/students/import") &&
                response.request().method() === "POST",
            { timeout: IMPORT_TIMEOUT }
        );

        importStarted = true;

        await startProgressObserver(page);

        await importButton.click();

        const importResponse = await importResponsePromise;

        assert.equal(
            importResponse.status(),
            200,
            "Import API request failed."
        );

        console.log("[OK] Import API response received.");

        await waitForImportReport(modal);

        console.log("[OK] Import completed screen displayed.");

        // Sample progress for an additional observation window.
        const sampledValues = await monitorProgress(
            page,
            3000
        );

        const recordedValues = await stopProgressObserver(page);

        const allProgressValues = [
            ...new Set([
                ...recordedValues,
                ...sampledValues,
            ]),
        ].sort((a, b) => a - b);

        console.log(
            "\n[OBSERVED PROGRESS VALUES]",
            allProgressValues
        );

        const hasIntermediateProgress =
            allProgressValues.some(value =>
                value > 0 && value < 100
            );

        if (hasIntermediateProgress) {
            console.log("[OK] Intermediate progress observed.");
        } else {
            console.log(
                "[INFO] No intermediate progress value observed."
            );
        }

        // Verify final report.
        await modal.getByText("Ahmed Mohamed Ali", {
            exact: true,
        }).waitFor({
            state: "visible",
        });

        await modal.getByText(
            /firstName: First name is required/i
        ).waitFor({
            state: "visible",
        });

        await modal.getByText("Students saved", {
            exact: true,
        }).waitFor({
            state: "visible",
        });

        await modal.getByText("Failed records", {
            exact: true,
        }).waitFor({
            state: "visible",
        });

        await modal.getByText("50%", {
            exact: true,
        }).waitFor({
            state: "visible",
        });

        console.log("[OK] Final report displayed.");
        console.log("[OK] Successful student listed.");
        console.log("[OK] Failed row and reason listed.");
        console.log("[OK] Success rate displayed.");

        // ----------------------------------------------------
        // 9. Verify database and cleanup
        // ----------------------------------------------------

        console.log(
            "\n[9/9] Verifying database and cleanup..."
        );

        const saved = verifyDatabaseRecords();

        console.log("[OK] Student saved.");
        console.log("[OK] Admission number preserved.");
        console.log("[OK] Class enrollment created.");
        console.log("[OK] Parent relationship created.");

        console.log("[DATABASE RECORD]", saved);

        const cleanup = cleanupTestRecords();

        assert.equal(cleanup.deletedStudents, 1);
        assert.equal(cleanup.deletedParents, 1);

        cleanupCompleted = true;

        console.log("[OK] Test student deleted.");
        console.log("[OK] Test parent deleted.");

        console.log("\n====================================");
        console.log("GRADE 1 CSV UI TEST PASSED");
        console.log("Login: PASS");
        console.log("Session: PASS");
        console.log("Grade 1 modal: PASS");
        console.log("Help guide: PASS");
        console.log("File selection: PASS");
        console.log("Validation preview: PASS");
        console.log("Partial import: PASS");
        console.log("Import report: PASS");
        console.log("Success details: PASS");
        console.log("Failure details: PASS");
        console.log("Database verification: PASS");
        console.log("Cleanup: PASS");

        console.log(
            "Progress updates:",
            hasIntermediateProgress
                ? "OBSERVED"
                : "NOT CONFIRMED"
        );

        console.log("====================================");

    } catch (error) {
        console.error("\n[TEST FAILED]");
        console.error(error);

        if (importStarted && !cleanupCompleted) {
            console.error("\n[WARNING]");
            console.error(
                "The import may have saved test records."
            );
            console.error(
                "Admission number:",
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

                const cleanup = cleanupTestRecords();

                console.log("[CLEANUP RESULT]", cleanup);

                if (cleanup.deletedStudents !== 1) {
                    throw new Error(
                        "Expected to delete exactly one test student."
                    );
                }

                cleanupCompleted = true;

            } catch (cleanupError) {
                console.error(
                    "[CLEANUP FAILED]",
                    cleanupError
                );

                console.error(
                    "Inspect the school database before running another test."
                );

                process.exitCode = 1;
            }
        }
    }
}

main();
