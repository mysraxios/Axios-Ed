import { NextResponse } from "next/server";
import { and, desc, eq, sql } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { requireApiPermission, ApiAuthorizationError } from "@/auth/api-authorization";
import { getSchoolDB } from "@/db";
import {
  academicYears,
  feeCategories, feeStructures, studentInvoices, studentInvoiceItems,
  studentEnrollments, students, schoolClases, paymentAllocations, studentPayments, financialAuditLogs,
} from "@/db/schema";
import { ensureFinanceSettings, moneyToMinor, nowIso, auditFinance } from "@/lib/finance-server";

export async function GET(request: Request) {
  try {
    const session = await requireApiPermission(request, "finance.read");
    const db = await getSchoolDB();
    const settings = await ensureFinanceSettings(db, session.user.id);
    const url = new URL(request.url);
    const yearId = url.searchParams.get("academicYearId");
    const activeYear = yearId
      ? await db.query.academicYears.findFirst({ where: eq(academicYears.id, yearId) })
      : await db.query.academicYears.findFirst({ where: eq(academicYears.isActive, true) });

    const [categories, structures, classes] = await Promise.all([
      db.select().from(feeCategories).orderBy(feeCategories.name),
      db.select().from(feeStructures).orderBy(desc(feeStructures.createdAt)),
      db.select().from(schoolClases).orderBy(schoolClases.gradeLevel),
    ]);

    const invoiceRows = await db.select({
      id: studentInvoices.id,
      invoiceNumber: studentInvoices.invoiceNumber,
      enrollmentId: studentInvoices.enrollmentId,
      academicYearId: studentInvoices.academicYearId,
      issueDate: studentInvoices.issueDate,
      dueDate: studentInvoices.dueDate,
      status: studentInvoices.status,
      total: studentInvoices.total,
      currencyCode: studentInvoices.currencyCode,
      studentId: students.id,
      admissionNumber: students.admissionNumber,
      firstName: students.firstName,
      middleName: students.middleName,
      lastName: students.lastName,
      className: schoolClases.name,
    }).from(studentInvoices)
      .innerJoin(studentEnrollments, eq(studentInvoices.enrollmentId, studentEnrollments.id))
      .innerJoin(students, eq(studentEnrollments.studentId, students.id))
      .innerJoin(schoolClases, eq(studentEnrollments.classId, schoolClases.id))
      .orderBy(desc(studentInvoices.issueDate), desc(studentInvoices.createdAt))
      .limit(300);

    const paidRows = await db.select({
      invoiceId: paymentAllocations.invoiceId,
      paid: sql<number>`coalesce(sum(${paymentAllocations.amount}), 0)`,
    }).from(paymentAllocations)
      .innerJoin(studentPayments, eq(paymentAllocations.paymentId, studentPayments.id))
      .where(eq(studentPayments.status, "posted"))
      .groupBy(paymentAllocations.invoiceId);
    const paidByInvoice = new Map(paidRows.map((row) => [row.invoiceId, Number(row.paid)] as const));
    const invoices = invoiceRows.map((invoice) => {
      const paid = paidByInvoice.get(invoice.id) ?? 0;
      return { ...invoice, studentName: [invoice.firstName, invoice.middleName, invoice.lastName].filter(Boolean).join(" "), paid, balance: invoice.status === "void" ? 0 : Math.max(0, invoice.total - paid) };
    });

    const enrollments = activeYear ? await db.select({
      id: studentEnrollments.id,
      studentId: students.id,
      admissionNumber: students.admissionNumber,
      firstName: students.firstName,
      middleName: students.middleName,
      lastName: students.lastName,
      classId: schoolClases.id,
      className: schoolClases.name,
    }).from(studentEnrollments)
      .innerJoin(students, eq(studentEnrollments.studentId, students.id))
      .innerJoin(schoolClases, eq(studentEnrollments.classId, schoolClases.id))
      .where(eq(studentEnrollments.academicYearId, activeYear.id))
      .orderBy(schoolClases.gradeLevel, students.firstName) : [];

    return NextResponse.json({ settings, activeYear, categories, structures, classes, invoices, enrollments });
  } catch (error) {
    const status = error instanceof ApiAuthorizationError ? error.status : 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to load fee data." }, { status });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const action = String(body.action ?? "");
    const session = action === "void_invoice"
      ? await requireApiPermission(request, "finance.approve")
      : await requireApiPermission(request, "finance.manage");
    const db = await getSchoolDB();
    const settings = await ensureFinanceSettings(db, session.user.id);

    if (action === "create_category") {
      const name = String(body.name ?? "").trim();
      if (!name) return NextResponse.json({ error: "Category name is required." }, { status: 400 });
      const id = randomUUID();
      await db.insert(feeCategories).values({ id, name, description: String(body.description ?? "").trim() || null, isActive: true, createdAt: nowIso(), createdByUserId: session.user.id });
      await db.insert(financialAuditLogs).values({ id: randomUUID(), entityType: "fee_category", entityId: id, action: "created", details: JSON.stringify({ name }), actorUserId: session.user.id, createdAt: nowIso() });
      return NextResponse.json({ success: true, id }, { status: 201 });
    }

    if (action === "create_structure") {
      const academicYearId = String(body.academicYearId ?? "");
      const categoryId = String(body.categoryId ?? "");
      const name = String(body.name ?? "").trim();
      const classId = body.classId ? String(body.classId) : null;
      const amount = moneyToMinor(body.amount, settings.currencyScale);
      const frequency = String(body.frequency ?? "one_time");
      if (!academicYearId || !categoryId || !name || amount <= 0 || !["one_time", "term", "monthly", "yearly"].includes(frequency)) {
        return NextResponse.json({ error: "Complete the fee structure fields with a valid amount." }, { status: 400 });
      }
      const id = randomUUID();
      await db.insert(feeStructures).values({
        id, academicYearId, classId, categoryId, name, amount, frequency,
        term: String(body.term ?? "").trim() || null,
        dueDate: String(body.dueDate ?? "").trim() || null,
        isActive: true, createdAt: nowIso(), createdByUserId: session.user.id,
      });
      await db.insert(financialAuditLogs).values({ id: randomUUID(), entityType: "fee_structure", entityId: id, action: "created", details: JSON.stringify({ academicYearId, classId, categoryId, name, amount, frequency }), actorUserId: session.user.id, createdAt: nowIso() });
      return NextResponse.json({ success: true, id }, { status: 201 });
    }

    if (action === "generate_invoices") {
      const structureId = String(body.structureId ?? "");
      const structure = await db.query.feeStructures.findFirst({ where: eq(feeStructures.id, structureId) });
      if (!structure || !structure.isActive) return NextResponse.json({ error: "Active fee structure not found." }, { status: 404 });
      const enrollmentCondition = structure.classId
        ? and(
            eq(studentEnrollments.academicYearId, structure.academicYearId),
            eq(studentEnrollments.classId, structure.classId),
          )
        : eq(studentEnrollments.academicYearId, structure.academicYearId);
      const enrollments = await db.select({ id: studentEnrollments.id })
        .from(studentEnrollments)
        .where(enrollmentCondition);
      const now = nowIso();
      const result = db.transaction((tx) => {
        let created = 0;
        for (const enrollment of enrollments) {
          const invoiceId = randomUUID();
          const invoiceNumber = `${settings.invoicePrefix}-${now.slice(0, 10).replaceAll("-", "")}-${invoiceId.slice(0, 8).toUpperCase()}`;
          const inserted = tx.insert(studentInvoices).values({
            id: invoiceId, invoiceNumber, enrollmentId: enrollment.id,
            academicYearId: structure.academicYearId, feeStructureId: structure.id,
            issueDate: now.slice(0, 10), dueDate: structure.dueDate,
            status: "issued", subtotal: structure.amount, discountTotal: 0,
            total: structure.amount, currencyCode: settings.currencyCode,
            notes: null, createdAt: now, createdByUserId: session.user.id, issuedAt: now,
            voidedAt: null, voidedByUserId: null, voidReason: null,
          }).onConflictDoNothing().run();
          if (inserted.changes > 0) {
            tx.insert(studentInvoiceItems).values({
              id: randomUUID(), invoiceId, categoryId: structure.categoryId,
              description: structure.name, quantity: 1, unitAmount: structure.amount,
              discountAmount: 0, lineTotal: structure.amount,
            }).run();
            auditFinance(tx, session.user.id, "student_invoice", invoiceId, "issued_from_fee_structure", { structureId, enrollmentId: enrollment.id });
            created++;
          }
        }
        return created;
      });
      return NextResponse.json({ success: true, created: result, skipped: enrollments.length - result });
    }

    if (action === "create_invoice") {
      const enrollmentId = String(body.enrollmentId ?? "");
      const dueDate = String(body.dueDate ?? "").trim() || null;
      const items = Array.isArray(body.items) ? body.items as Array<Record<string, unknown>> : [];
      if (!enrollmentId || !items.length) return NextResponse.json({ error: "Select a student and add at least one invoice item." }, { status: 400 });
      const enrollment = await db.query.studentEnrollments.findFirst({ where: eq(studentEnrollments.id, enrollmentId) });
      if (!enrollment) return NextResponse.json({ error: "Student enrollment not found." }, { status: 404 });
      const normalized = items.map((item) => {
        const quantity = Math.max(1, Math.floor(Number(item.quantity ?? 1)));
        const unitAmount = moneyToMinor(item.amount, settings.currencyScale);
        const discountAmount = moneyToMinor(item.discount ?? 0, settings.currencyScale);
        if (!String(item.description ?? "").trim() || unitAmount <= 0 || discountAmount > quantity * unitAmount) throw new Error("Invoice item details or discount are invalid.");
        return { description: String(item.description).trim(), quantity, unitAmount, discountAmount, lineTotal: quantity * unitAmount - discountAmount, categoryId: item.categoryId ? String(item.categoryId) : null };
      });
      const subtotal = normalized.reduce((sum, item) => sum + item.quantity * item.unitAmount, 0);
      const discountTotal = normalized.reduce((sum, item) => sum + item.discountAmount, 0);
      const total = subtotal - discountTotal;
      if (total < 0) return NextResponse.json({ error: "Discount cannot exceed the invoice subtotal." }, { status: 400 });
      const now = nowIso();
      const id = randomUUID();
      const invoiceNumber = `${settings.invoicePrefix}-${now.slice(0, 10).replaceAll("-", "")}-${id.slice(0, 8).toUpperCase()}`;
      db.transaction((tx) => {
        tx.insert(studentInvoices).values({
          id, invoiceNumber, enrollmentId, academicYearId: enrollment.academicYearId,
          feeStructureId: null, issueDate: now.slice(0, 10), dueDate, status: "issued",
          subtotal, discountTotal, total, currencyCode: settings.currencyCode,
          notes: String(body.notes ?? "").trim() || null, createdAt: now,
          createdByUserId: session.user.id, issuedAt: now, voidedAt: null, voidedByUserId: null, voidReason: null,
        }).run();
        for (const item of normalized) tx.insert(studentInvoiceItems).values({ id: randomUUID(), invoiceId: id, ...item }).run();
        auditFinance(tx, session.user.id, "student_invoice", id, "issued", { invoiceNumber, total, discountTotal });
      });
      return NextResponse.json({ success: true, id, invoiceNumber, total }, { status: 201 });
    }

    if (action === "void_invoice") {
      const invoiceId = String(body.invoiceId ?? "");
      const reason = String(body.reason ?? "").trim();
      if (!invoiceId || !reason) return NextResponse.json({ error: "Invoice and void reason are required." }, { status: 400 });
      const invoice = await db.query.studentInvoices.findFirst({ where: eq(studentInvoices.id, invoiceId) });
      if (!invoice || invoice.status === "void") return NextResponse.json({ error: "Invoice is not available to void." }, { status: 404 });
      const now = nowIso();
      db.transaction((tx) => {
        const [paidRow] = tx.select({ paid: sql<number>`coalesce(sum(${paymentAllocations.amount}),0)` })
          .from(paymentAllocations)
          .innerJoin(studentPayments, eq(paymentAllocations.paymentId, studentPayments.id))
          .where(and(eq(paymentAllocations.invoiceId, invoiceId), eq(studentPayments.status, "posted")))
          .all();
        if (Number(paidRow?.paid ?? 0) > 0) throw new Error("An invoice with payments cannot be voided. Reverse its payments first.");
        tx.update(studentInvoices).set({ status: "void", voidedAt: now, voidedByUserId: session.user.id, voidReason: reason }).where(eq(studentInvoices.id, invoiceId)).run();
        auditFinance(tx, session.user.id, "student_invoice", invoiceId, "voided", { reason });
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Unsupported finance action." }, { status: 400 });
  } catch (error) {
    const status = error instanceof ApiAuthorizationError ? error.status : 500;
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to process fee operation." }, { status });
  }
}
