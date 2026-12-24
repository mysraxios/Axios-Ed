const test = require("node:test");
const assert = require("node:assert/strict");
const { chromium } = require("@playwright/test");
const { randomUUID } = require("node:crypto");

const BASE_URL = "http://localhost:3000";

// Test account
const PRINCIPAL_EMAIL = "performance@test.com";
const PRINCIPAL_PASSWORD = "12345678";

// Existing classes in the performance school
const REGULAR_CLASS = "Performance Grade 2";
const GRADE_ONE_CLASS = "Performance Grade 1";
// Real database writes are disabled unless explicitly enabled.
const COMMIT_ENABLED = process.env.CSV_IMPORT_COMMIT === "YES";

const CSV_HEADERS = [
    "admissionNumber",
    "firstName",
    "middleName",
    "lastName",
    "dateOfBirth",
    "gender",
    "nationality",
    "phone",
    "address",
    "city",
    "parentName",
    "parentPhone",
    "className",
];

function uniqueId() {
    return randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase();
}

function makeStudent(overrides = {}) {
    const id = uniqueId();

    return {
        admissionNumber: `CSV-${id}`,
        firstName: `CSVStudent${id}`,
        middleName: "Test",
        lastName: "Import",
        dateOfBirth: "2015-01-15",
        gender: "male",
        nationality: "Sudanese",
        phone: `09${id.slice(0, 8)}`,
        address: "Test Street",
        city: "Khartoum",
        parentName: `CSVParent${id}`,
        parentPhone: `01${id.slice(0, 8)}`,
        className: REGULAR_CLASS,
        ...overrides,
    };
}

function makeCsv(rows) {
    const escape = (value) => {
        const text = String(value ?? "");

        if (/[",\r\n]/.test(text)) {
            return `"${text.replace(/"/g, '""')}"`;
        }

        return text;
    };

    return [
        CSV_HEADERS.join(","),
        ...rows.map((row) =>
            CSV_HEADERS.map((header) => escape(row[header])).join(",")
        ),
    ].join("\r\n");
}

// async function login(page) {
//     await page.goto(`${BASE_URL}/login`);

//     await page.locator("#email").fill(PRINCIPAL_EMAIL);
//     await page.locator("#password").fill(PRINCIPAL_PASSWORD);

//     await page.getByRole("button", { name: "Sign in" }).click();

//     await page.waitForURL(
//         (url) => !url.pathname.includes("/login"),
//         { timeout: 30000 }
//     );

//     if (new URL(page.url()).pathname === "/change-password") {
//         throw new Error(
//             "The account requires an initial password change. " +
//             "Complete that step before running the CSV tests."
//         );
//     }

//     await page.goto(`${BASE_URL}/students`);

//     await page.getByRole("button", {
//         name: "Import CSV",
//         exact: true,
//     }).waitFor({ timeout: 30000 });
// }
async function login(page) {
    page.on("request", (request) => {
    if (request.url().includes("/api/auth/sign-in/email")) {
        console.log("[AUTH REQUEST]", request.method());

        try {
            const body = request.postDataJSON();

            console.log("[AUTH EMAIL]", body.email);
            console.log("[AUTH EMAIL TYPE]", typeof body.email);
            console.log("[AUTH EMAIL LENGTH]", body.email?.length);
        } catch (error) {
            console.log("[AUTH BODY ERROR]", error.message);
        }
    }
});

    page.on("response", async (response) => {
        if (response.url().includes("/api/auth")) {
            console.log(
                "[AUTH RESPONSE]",
                response.status(),
                response.url()
            );

            try {
                console.log(
                    "[AUTH BODY]",
                    await response.text()
                );
            } catch {}
        }
    });

    page.on("requestfailed", (request) => {
        if (request.url().includes("/api/auth")) {
            console.log(
                "[AUTH FAILED]",
                request.url(),
                request.failure()?.errorText
            );
        }
    });

    page.on("pageerror", (error) => {
        console.log("[PAGE ERROR]", error.message);
    });

    await page.goto(`${BASE_URL}/login`, {
        waitUntil: "domcontentloaded",
        timeout: 60000,
    });

   const emailInput = page.locator("#email");
const passwordInput = page.locator("#password");

await emailInput.waitFor({ state: "visible" });

// تأكد من اكتمال تهيئة واجهة الدخول.
await page.waitForTimeout(1000);

await emailInput.fill(PRINCIPAL_EMAIL);
await passwordInput.fill(PRINCIPAL_PASSWORD);

// تحقق من القيم قبل الضغط على Sign in.
const actualEmail = await emailInput.inputValue();
const actualPassword = await passwordInput.inputValue();

console.log("[FORM EMAIL]", JSON.stringify(actualEmail));
console.log("[FORM EMAIL LENGTH]", actualEmail.length);
console.log("[FORM PASSWORD LENGTH]", actualPassword.length);

if (actualEmail !== PRINCIPAL_EMAIL) {
    throw new Error("Email field value does not match the test account.");
}

if (actualPassword !== PRINCIPAL_PASSWORD) {
    throw new Error("Password field was not populated correctly.");
}
    console.log("[LOGIN] Clicking Sign in");

    await page.getByRole("button", {
        name: "Sign in",
    }).click();
await page.waitForTimeout(3000);

console.log("[POST-LOGIN URL]", page.url());
console.log(
    "[POST-LOGIN BUTTON]",
    await page.locator('button[type="submit"]').innerText().catch(() => "not found")
);

const cookies = await page.context().cookies();

console.log(
    "[AUTH COOKIES]",
    cookies
        .filter((cookie) => cookie.name.toLowerCase().includes("session"))
        .map((cookie) => ({
            name: cookie.name,
            httpOnly: cookie.httpOnly,
            sameSite: cookie.sameSite,
            secure: cookie.secure,
        }))
);

console.log(
    "[LOGIN PAGE ERRORS]",
    await page.locator("body").innerText()
);


    await page.waitForTimeout(20000);

    console.log("[LOGIN] Current URL:", page.url());
    console.log(
        "[LOGIN] Visible text:",
        (await page.locator("body").innerText()).slice(0, 2000)
    );

    if (new URL(page.url()).pathname === "/change-password") {
        throw new Error("Initial password change required.");
    }

    if (new URL(page.url()).pathname === "/login") {
        throw new Error("Login did not succeed. See AUTH diagnostics above.");
    }

    await page.goto(`${BASE_URL}/students`, {
        waitUntil: "domcontentloaded",
        timeout: 60000,
    });

    await page.getByRole("button", {
        name: "Import CSV",
        exact: true,
    }).waitFor({ timeout: 30000 });
}
async function selectCsv(page, csv, filename) {
    await page.locator('input[type="file"][accept*=".csv"]').setInputFiles({
        name: filename,
        mimeType: "text/csv",
        buffer: Buffer.from(csv, "utf8"),
    });
}

async function validateCsv(page) {
    await page.getByRole("button", {
        name: "Validate CSV",
    }).click();

    await page.getByText("Validation report").waitFor({
        timeout: 30000,
    });
}

async function startImport(page, expectedValidRows) {
    await page.getByRole("button", {
        name: new RegExp(`Import \\(${expectedValidRows}\\)`),
    }).click();

    await page.getByText("Import report").waitFor({
        timeout: 90000,
    });
}

// async function openGradeOneImport(page) {
//     await page.goto(`${BASE_URL}/students`);

//     await page.getByRole("button", {
//         name: "Grade 1 CSV",
//         exact: true,
//     }).click();

//     await page.getByText("Grade 1 Student Admission").waitFor({
//         timeout: 15000,
//     });
// }

async function openGradeOneImport(page) {
    await page.goto(`${BASE_URL}/students`, {
        waitUntil: "domcontentloaded",
    });

    const gradeOneButton = page.getByRole("button", {
        name: "Grade 1 CSV",
        exact: true,
    });

    await gradeOneButton.waitFor({ state: "visible" });
    await gradeOneButton.click();

    // تأكد أن نافذة الاستيراد ظهرت فعلًا.
    const fileInput = page.locator('input[type="file"][accept*=".csv"]');

    await fileInput.waitFor({
        state: "attached",
        timeout: 15000,
    });

    console.log("[GRADE 1] URL after opening:", page.url());
    console.log(
        "[GRADE 1] File inputs:",
        await fileInput.count()
    );

    console.log(
        "[GRADE 1] Dialog visible:",
        await page.locator('[role="dialog"]').count()
    );

    console.log(
        "[GRADE 1] Page text after opening:",
        (await page.locator("body").innerText()).slice(0, 1200)
    );
}

test(
    "Students CSV import: partial import and Grade 1 default class",
    {
        skip: !COMMIT_ENABLED,
        timeout: 240000,
    },
    async () => {
        const browser = await chromium.launch({
            headless: true,
        });

        const context = await browser.newContext();

        // Set interface language only. Authentication is performed
        // through the real login form.
        await context.addCookies([
            {
                name: "school-locale",
                value: "en",
                domain: "localhost",
                path: "/",
            },
        ]);

        const page = await context.newPage();
        page.setDefaultTimeout(30000);
page.setDefaultNavigationTimeout(60000);

        try {
            // -------------------------------------------------
            // Login
            // -------------------------------------------------

            console.log("\n[1/5] Logging in as principal...");

            await login(page);

            console.log("[OK] Principal login successful.");

            // -------------------------------------------------
            // Test 1: Partial import
            // One valid student + one invalid student
            // -------------------------------------------------

            console.log("\n[2/5] Testing partial CSV import...");

            const validStudent = makeStudent();

            const invalidStudent = makeStudent({
                firstName: "",
            });

            const partialCsv = makeCsv([
                validStudent,
                invalidStudent,
            ]);

            await page.getByRole("button", {
                name: "Import CSV",
                exact: true,
            }).click();

            await selectCsv(
                page,
                partialCsv,
                "students-partial-test.csv"
            );
            console.log(
    "[GRADE 1] URL after selecting CSV:",
    page.url()
);

console.log(
    "[GRADE 1] Page text before validation:",
    (await page.locator("body").innerText()).slice(0, 1500)
);

            await validateCsv(page);
            console.log(
    "[GRADE 1] URL after validation:",
    page.url()
);

console.log(
    "[GRADE 1] Page text after validation:",
    (await page.locator("body").innerText()).slice(0, 2000)
);
            const previewText = await page.locator("body").innerText();


assert.match(
    previewText,
    /Validation report/,
    "Validation report should be visible."
);

assert.match(
    previewText,
    /First name is required/i,
    "The invalid row should explain the missing first name."
);

assert.match(
    previewText,
    new RegExp(validStudent.firstName),
    "The valid student should appear in the preview."
);

assert.match(
    previewText,
    /Ready to import\s*1/i,
    "Exactly one student should be ready for import."
);

            // Validation must accept one row and reject one row.
            await page.getByText("Ready to import").waitFor();

            // const previewText = await page.locator("body").innerText();

            assert.match(
                previewText,
                /Validation report/,
                "Validation report should be visible."
            );

            assert.match(
                previewText,
                /First name is required/i,
                "The invalid row should explain the missing first name."
            );

            assert.match(
                previewText,
                /CSVStudent/,
                "The valid student should appear in the preview."
            );

            console.log("[OK] Validation identified valid and invalid rows.");

            // Import only the valid student.
            await startImport(page, 1);

            const partialResult = await page.locator("body").innerText();

            assert.match(
                partialResult,
                /Import completed with errors/,
                "Partial import should report completion with errors."
            );

            assert.match(
                partialResult,
                new RegExp(validStudent.firstName),
                "The successful student should appear in the result."
            );

            assert.match(
                partialResult,
                /First name is required/i,
                "The failed row reason should appear in the final report."
            );

            console.log("[OK] Partial import completed and reported both outcomes.");

            // -------------------------------------------------
            // Test 2: Grade 1 default class
            // CSV className intentionally left blank.
            // -------------------------------------------------

            console.log("\n[3/5] Testing Grade 1 default class...");

            await openGradeOneImport(page);

            const gradeOneStudent = makeStudent({
                className: "",
            });

            const gradeOneCsv = makeCsv([
                gradeOneStudent,
            ]);

            await selectCsv(
                page,
                gradeOneCsv,
                "grade-one-import-test.csv"
            );

            await validateCsv(page);

            const gradeOnePreview = await page.locator("body").innerText();

            assert.match(
                gradeOnePreview,
                new RegExp(GRADE_ONE_CLASS, "i"),
                "Blank className should resolve to the Grade 1 default class."
            );

            assert.match(
                gradeOnePreview,
                new RegExp(gradeOneStudent.firstName),
                "Grade 1 student should appear in the preview."
            );

            console.log("[OK] Grade 1 default class was applied.");

            await startImport(page, 1);

            const gradeOneResult = await page.locator("body").innerText();

            assert.match(
                gradeOneResult,
                /Import completed/,
                "Grade 1 import should complete."
            );

            assert.match(
                gradeOneResult,
                new RegExp(gradeOneStudent.firstName),
                "Grade 1 student should appear in the successful results."
            );

            assert.match(
                gradeOneResult,
                new RegExp(GRADE_ONE_CLASS, "i"),
                "The imported student should belong to Grade 1."
            );

            console.log("[OK] Grade 1 student imported successfully.");

            // -------------------------------------------------
            // Final summary
            // -------------------------------------------------

            console.log("\n[4/5] CSV import tests passed.");
            console.log("[5/5] Both import workflows completed.");

            console.log("\nCreated test records:");
            console.log(`- ${validStudent.firstName}`);
            console.log(`- ${gradeOneStudent.firstName}`);

            console.log("\nThe intentionally invalid row was excluded:");
            console.log(`- ${invalidStudent.lastName} (missing firstName)`);

        } finally {
            await context.close();
            await browser.close();
        }
    }
);