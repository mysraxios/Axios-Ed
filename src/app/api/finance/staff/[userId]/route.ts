import { NextResponse } from "next/server";
import { and, desc, eq, inArray, ne } from "drizzle-orm";

import { getRequestSession } from "@/auth/session";
import { hasPermission, type Role } from "@/auth/permissions";
import { ApiAuthorizationError } from "@/auth/api-authorization";

import { centralDb } from "@/db/central";
import { user as centralUser } from "@/db/centeral-schema";
import { getSchoolDB } from "@/db";

import {
    financeSettings,
    staffProfiles,
    payrollItems,
    payrollPayments,
    payrollPeriods,
    staffAdvances,
    staffAdvanceRepayments,
} from "@/db/schema";

type RouteParams = {
    params: Promise<{
        userId: string;
    }>;
};

/**
 * GET
 *
 * Returns the financial statement of a staff member.
 *
 * Authorization:
 * - A staff member may view their own financial statement.
 * - Users with finance.read may view other staff statements.
 *
 * Security:
 * - Uses the authenticated request session.
 * - Reads the current role from the central database.
 * - Verifies the user's school membership.
 * - Verifies the target staff profile exists in the school database.
 * - Does not permit cross-school access.
 * - Does not modify financial records.
 */

export async function GET(
    request: Request,
    { params }: RouteParams,
) {
    try {
        // =========================================
        // 1. Authenticate request
        // =========================================

        const session = await getRequestSession(request.headers);

        if (!session?.user) {
            return NextResponse.json(
                { error: "Unauthorized." },
                { status: 401 },
            );
        }

        const { userId } = await params;

        if (!userId || typeof userId !== "string") {
            return NextResponse.json(
                { error: "Invalid staff user ID." },
                { status: 400 },
            );
        }

        // =========================================
        // 2. Verify current account and school
        // =========================================

        const [currentUser] = await centralDb
            .select({
                id: centralUser.id,
                schoolId: centralUser.schoolId,
                schoolRole: centralUser.schoolRole,
            })
            .from(centralUser)
            .where(eq(centralUser.id, session.user.id))
            .limit(1);

        if (
            !currentUser ||
            String(currentUser.schoolId) !== String(session.user.schoolId)
        ) {
            return NextResponse.json(
                { error: "Invalid account context." },
                { status: 401 },
            );
        }

        // =========================================
        // 3. Authorization
        // =========================================

        const isOwnStatement = userId === currentUser.id;

        const canViewOthers = hasPermission(
            currentUser.schoolRole as Role,
            "finance.read",
        );

        if (!isOwnStatement && !canViewOthers) {
            return NextResponse.json(
                {
                    error:
                        "You are not allowed to view this salary statement.",
                },
                { status: 403 },
            );
        }

        // =========================================
        // 4. Get school database
        // =========================================

        const db = await getSchoolDB();

        // =========================================
        // 5. Verify target staff profile
        // =========================================

        const [staffProfile] = await db
            .select({
                userId: staffProfiles.userId,
                employeeId: staffProfiles.employeeId,
                position: staffProfiles.position,
                departmentId: staffProfiles.departmentId,
            })
            .from(staffProfiles)
            .where(eq(staffProfiles.userId, userId))
            .limit(1);

        if (!staffProfile) {
            return NextResponse.json(
                { error: "Staff member not found." },
                { status: 404 },
            );
        }

        // =========================================
        // 6. Financial settings
        // =========================================

        const [settings] = await db
            .select({
                currencyCode: financeSettings.currencyCode,
                currencyScale: financeSettings.currencyScale,
            })
            .from(financeSettings)
            .limit(1);

        // =========================================
        // 7. Payroll items
        // =========================================

        const items = await db
            .select()
            .from(payrollItems)
            .where(eq(payrollItems.staffUserId, userId))
            .orderBy(desc(payrollItems.createdAt));

        const itemIds = items.map((item) => item.id);

        const periodIds = [
            ...new Set(items.map((item) => item.periodId)),
        ];

        // =========================================
        // 8. Payroll payments and periods
        // =========================================

        const payments = itemIds.length
            ? await db
                .select()
                .from(payrollPayments)
                .where(
                    inArray(
                        payrollPayments.payrollItemId,
                        itemIds,
                    ),
                )
                .orderBy(desc(payrollPayments.paidAt))
            : [];

        const periods = periodIds.length
            ? await db
                .select()
                .from(payrollPeriods)
                .where(
                    inArray(
                        payrollPeriods.id,
                        periodIds,
                    ),
                )
            : [];

        const periodById = new Map(
            periods.map((period) => [
                period.id,
                period,
            ]),
        );

        // =========================================
        // 9. Staff advances
        // =========================================

        const advances = await db
            .select()
            .from(staffAdvances)
            .where(
                and(
                    eq(staffAdvances.staffUserId, userId),
                    ne(staffAdvances.status, "void"),
                ),
            )
            .orderBy(desc(staffAdvances.createdAt));

        const advanceIds = advances.map(
            (advance) => advance.id,
        );

        const repayments = advanceIds.length
            ? await db
                .select()
                .from(staffAdvanceRepayments)
                .where(
                    inArray(
                        staffAdvanceRepayments.advanceId,
                        advanceIds,
                    ),
                )
            : [];

        // =========================================
        // 10. Build salary statement
        // =========================================

        const salaryItems = items.map((item) => {
            const period = periodById.get(item.periodId);

            const itemPayments = payments.filter(
                (payment) =>
                    payment.payrollItemId === item.id &&
                    payment.status === "posted",
            );

            const paid = itemPayments.reduce(
                (sum, payment) => sum + payment.amount,
                0,
            );

            return {
                id: item.id,

                year: period?.periodYear ?? null,
                month: period?.periodMonth ?? null,

                periodStatus: period?.status ?? "unknown",

                basicSalary: item.basicSalary,
                allowances: item.allowancesTotal,

                deductions:
                    item.deductionsTotal +
                    item.advanceDeduction,

                due: item.netSalary,
                paid,

                balance: Math.max(
                    0,
                    item.netSalary - paid,
                ),

                currencyCode: item.currencyCode,

                payments: itemPayments.map((payment) => ({
                    id: payment.id,
                    amount: payment.amount,
                    paidAt: payment.paidAt,
                    paymentMethod: payment.paymentMethod,
                    reference: payment.reference,
                })),
            };
        });

        // =========================================
        // 11. Build advance statement
        // =========================================

        const advanceReport = advances.map((advance) => {
            const repaid = repayments
                .filter(
                    (repayment) =>
                        repayment.advanceId === advance.id,
                )
                .reduce(
                    (sum, repayment) =>
                        sum + repayment.amount,
                    0,
                );

            return {
                id: advance.id,
                amount: advance.amount,
                issuedAt: advance.issuedAt,
                purpose: advance.purpose,
                status: advance.status,

                repaid,

                balance: Math.max(
                    0,
                    advance.amount - repaid,
                ),
            };
        });

        // =========================================
        // 12. Summary
        // =========================================

        const summary = {
            totalDue: salaryItems.reduce(
                (sum, item) => sum + item.due,
                0,
            ),

            totalPaid: salaryItems.reduce(
                (sum, item) => sum + item.paid,
                0,
            ),

            outstanding: salaryItems.reduce(
                (sum, item) => sum + item.balance,
                0,
            ),
        };

        // =========================================
        // 13. Response
        // =========================================

        return NextResponse.json({
            staff: staffProfile,

            currencyCode: settings?.currencyCode ?? "SDG",
            currencyScale: settings?.currencyScale ?? 2,

            summary,

            salaryItems,

            advances: advanceReport,
        });

    } catch (error) {
        if (error instanceof ApiAuthorizationError) {
            return NextResponse.json(
                { error: error.message },
                { status: error.status },
            );
        }

        console.error(
            "GET /api/finance/staff/[userId] failed:",
            error,
        );

        return NextResponse.json(
            {
                error: "Failed to load staff financial statement.",
            },
            { status: 500 },
        );
    }
}