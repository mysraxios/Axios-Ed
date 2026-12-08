
const { chromium } = require("@playwright/test");
const assert = require("node:assert/strict");

const BASE_URL = "http://localhost:3000";
const EMAIL = "performance@test.com";
const PASSWORD = "12345678";
const EXPECTED_CLASS = "Performance Grade 1";

async function main() {
    const browser = await chromium.launch({
        headless: false,
    });

    const context = await browser.newContext();
    const page = await context.newPage();

    const importRequests = [];

    page.on("request", (request) => {
        if (request.url().includes("/api/students/import")) {
            importRequests.push({
                method: request.method(),
                url: request.url(),
            });
        }
    });

    try {
        // -----------------------------------------
        // 1. Login
        // -----------------------------------------

        console.log("\n[1/5] Logging in...");

        await page.goto(`${BASE_URL}/login`);

        await page.locator("#email").fill(EMAIL);
        await page.locator("#password").fill(PASSWORD);

        const loginResponsePromise = page.waitForResponse(
            (response) =>
                response.url().includes("/api/auth/sign-in/email"),
            { timeout: 20000 }
        );

        await page.getByRole("button", {
            name: /sign in/i,
        }).click();

        const loginResponse = await loginResponsePromise;

        console.log("[LOGIN STATUS]", loginResponse.status());

        assert.equal(
            loginResponse.status(),
            200,
            "Login failed."
        );

        await page.waitForURL(
            (url) => !url.pathname.includes("/login"),
            { timeout: 20000 }
        );

        console.log("[OK] Login successful.");

        // -----------------------------------------
        // 2. Verify session
        // -----------------------------------------

        console.log("\n[2/5] Verifying session...");

        const sessionResponse = await page.request.get(
            `${BASE_URL}/api/auth/get-session`
        );

        assert.equal(
            sessionResponse.status(),
            200,
            "Session request failed."
        );

        const session = await sessionResponse.json();

        assert.ok(
            session?.user,
            "No authenticated user."
        );

        console.log("[SESSION]", {
            email: session.user.email,
            schoolId: session.user.schoolId,
            schoolRole: session.user.schoolRole,
        });

        assert.equal(
            session.user.schoolId,
            3,
            "Wrong school ID."
        );

        assert.equal(
            session.user.schoolRole,
            "principal",
            "User is not a principal."
        );

        console.log("[OK] Principal session verified.");

        // -----------------------------------------
        // 3. Open Students page
        // -----------------------------------------

        console.log("\n[3/5] Opening Students page...");

        const studentsResponse = await page.goto(
            `${BASE_URL}/students`
        );

        assert.equal(
            studentsResponse.status(),
            200,
            "Students page failed to load."
        );

        const studentsHeading = page.locator("h1").filter({
            hasText: /students|الطلاب|élèves/i,
        });

        await studentsHeading.waitFor({
            state: "visible",
            timeout: 15000,
        });

        console.log(
            "[PAGE HEADING]",
            await studentsHeading.first().innerText()
        );

        console.log("[OK] Students page loaded.");

        // -----------------------------------------
        // 4. Open Grade 1 CSV modal
        // -----------------------------------------

        console.log("\n[4/5] Opening Grade 1 CSV...");

        const gradeOneButton = page.getByRole("button", {
            name: /grade 1 csv|ملف csv للصف الأول|csv première année/i,
        });

        await gradeOneButton.waitFor({
            state: "visible",
            timeout: 10000,
        });

        assert.equal(
            await gradeOneButton.count(),
            1,
            "Expected exactly one Grade 1 CSV button."
        );

        await gradeOneButton.click();

        const modalHeading = page.locator("h2").filter({
            hasText: /grade 1 student admission|قبول طلاب الصف الأول|admission des élèves de première année/i,
        });

        await modalHeading.waitFor({
            state: "visible",
            timeout: 10000,
        });

        console.log(
            "[MODAL TITLE]",
            await modalHeading.innerText()
        );

        console.log("[OK] Grade 1 CSV modal opened.");

        // -----------------------------------------
        // 5. Verify default class and CSV input
        // -----------------------------------------

        console.log("\n[5/5] Checking default class and file input...");

        // Restrict all checks to the import modal.
        const modal = page.locator("div.fixed.inset-0").filter({
            has: modalHeading,
        });

        assert.equal(
            await modal.count(),
            1,
            "Expected exactly one import modal."
        );

        // The default class is displayed in the modal subtitle.
        const modalSubtitle = modal.locator("header p");

        await modalSubtitle.waitFor({
            state: "visible",
            timeout: 10000,
        });

        const subtitleText = await modalSubtitle.innerText();

        console.log("[MODAL SUBTITLE]", subtitleText);

        assert.ok(
            subtitleText.includes(EXPECTED_CLASS),
            `Wrong default class. Expected "${EXPECTED_CLASS}", received "${subtitleText}".`
        );

        console.log(
            `[OK] Default class is "${EXPECTED_CLASS}".`
        );

        // Verify CSV file input inside the modal.
        const fileInput = modal.locator(
            'input[type="file"][accept*=".csv"]'
        );

        assert.equal(
            await fileInput.count(),
            1,
            "CSV file input was not found inside the modal."
        );

        console.log("[FILE INPUT]", {
            count: await fileInput.count(),
            accept: await fileInput.getAttribute("accept"),
        });

        // Verify that no import request was sent.
        assert.equal(
            importRequests.length,
            0,
            "Unexpected CSV import API request detected."
        );

        console.log("[OK] No CSV import request was sent.");

        console.log("\n====================================");
        console.log("GRADE 1 MODAL TEST PASSED");
        console.log("Login: OK");
        console.log("Session: OK");
        console.log("Students page: OK");
        console.log("Modal: OK");
        console.log("Default class: OK");
        console.log("CSV input: OK");
        console.log("Import requests: 0");
        console.log("Database writes: NONE");
        console.log("====================================");

    } catch (error) {
        console.error("\n[TEST FAILED]");
        console.error(error);

        console.log("[IMPORT REQUESTS]", importRequests);

        process.exitCode = 1;

    } finally {
        await browser.close();
    }
}

main();
