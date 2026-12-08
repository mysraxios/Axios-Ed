"use client";

import { useState } from "react";
import { useLanguage } from "@/components/providers/LanguageProvider";
import { studentsUiTranslations } from "@/lib/i18n/translations";
import StudentImport from "./StudentImport"
type SchoolClass = {
  id: string;
  name: string;
  gradeLevel: number;
};

type Student = {
  id: string;
  name: string;
  parentName: string;
  parentPhone: string;
  classId: string;
  className: string;
};

type ParentMatch = {
  id: string;
  name: string;
  phone: string;
};

type Props = {
  classes: SchoolClass[];
  students: Student[];
  academicYearName: string;
};

export default function StudentsManager({ classes, students, academicYearName }: Props) {
  const { locale, direction } = useLanguage();
  const studentLabels = studentsUiTranslations[locale] as unknown as Record<string, string>;
  const tx = (label: string) => studentLabels[label] ?? label;
 const gradeOneClass = classes.find(
  (schoolClass) => schoolClass.gradeLevel === 1,
);
  // =========================
  // Student form
  // =========================
const [showImport, setShowImport] = useState(false);
  const [importDefaultClassName, setImportDefaultClassName] = useState<string | undefined>(undefined);
  const [gradeOneAdmission, setGradeOneAdmission] = useState(false);
  const [admissionNumber, setAdmissionNumber] = useState("");

  const [firstName, setFirstName] = useState("");

  const [middleName, setMiddleName] = useState("");

  const [lastName, setLastName] = useState("");

  const [dateOfBirth, setDateOfBirth] = useState("");

  const [gender, setGender] = useState("");

  const [nationality, setNationality] = useState("");

  const [nationalId, setNationalId] = useState("");

  const [photo, setPhoto] = useState("");

  const [phone, setPhone] = useState("");

  const [email, setEmail] = useState("");

  const [address, setAddress] = useState("");

  const [city, setCity] = useState("");

  const [notes, setNotes] = useState("");

  // =========================
  // Parent
  // =========================

  const [parentName, setParentName] = useState("");

  const [parentPhone, setParentPhone] = useState("");

  // =========================
  // Enrollment
  // =========================

  const [classId, setClassId] = useState("");

  // =========================
  // UI state
  // =========================

  const [loading, setLoading] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);

  const [parentMatches, setParentMatches] = useState<ParentMatch[]>([]);

  const [showParentChoice, setShowParentChoice] = useState(false);

  const [showForm, setShowForm] = useState(false);

  const [search, setSearch] = useState("");

  const [filterClassId, setFilterClassId] = useState("");

  // =========================
  // Validation
  // =========================

  function validateCreateForm() {
    if (!admissionNumber.trim()) {
      alert(tx("Admission number is required."));
      return false;
    }

    if (!firstName.trim()) {
      alert(tx("First name is required."));
      return false;
    }

    if (!middleName.trim()) {
      alert(tx("Middle name is required."));
      return false;
    }

    if (!lastName.trim()) {
      alert(tx("Last name is required."));
      return false;
    }

    if (!dateOfBirth) {
      alert(tx("Date of birth is required."));
      return false;
    }

    if (!gender.trim()) {
      alert(tx("Gender is required."));
      return false;
    }

    if (!nationality.trim()) {
      alert(tx("Nationality is required."));
      return false;
    }

    if (!phone.trim()) {
      alert(tx("Student phone is required."));
      return false;
    }

    if (!address.trim()) {
      alert(tx("Address is required."));
      return false;
    }

    if (!city.trim()) {
      alert(tx("City is required."));
      return false;
    }

    if (!parentName.trim()) {
      alert(tx("Parent name is required."));
      return false;
    }

    if (!parentPhone.trim()) {
      alert(tx("Parent phone is required."));
      return false;
    }

    if (!classId) {
      alert(tx("Please select a class."));
      return false;
    }

    return true;
  }

  // =========================
  // Check parent
  // =========================

  async function checkParent() {
    if (!validateCreateForm()) {
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/students/check-parent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          parentName: parentName.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? tx("Failed to check parent"));
      }

      if (data.exists && data.parents?.length > 0) {
        setParentMatches(data.parents);

        setShowParentChoice(true);

        return;
      }

      await createStudent("create");
    } catch (error) {
      console.error(error);

      alert(error instanceof Error ? error.message : tx("Failed to check parent"));
    } finally {
      setLoading(false);
    }
  }

  // =========================
  // Create student
  // =========================

  async function createStudent(
    parentAction: "create" | "link",
    existingParentId?: string,
  ) {
    const response = await fetch("/api/students", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        admissionNumber: admissionNumber.trim(),

        firstName: firstName.trim(),

        middleName: middleName.trim(),

        lastName: lastName.trim(),

        dateOfBirth,

        gender: gender.trim(),

        nationality: nationality.trim(),

        nationalId: nationalId.trim() || null,

        photo: photo.trim() || null,

        phone: phone.trim(),

        email: email.trim() || null,

        address: address.trim(),

        city: city.trim(),

        notes: notes.trim() || null,

        parentName: parentName.trim(),

        parentPhone: parentPhone.trim(),

        classId,

        parentAction,

        existingParentId,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error ?? tx("Failed to create student"));
    }

    resetForm();

    window.location.reload();
  }

  // =========================
  // Link existing parent
  // =========================

  async function linkParent(parent: ParentMatch) {
    setShowParentChoice(false);

    setLoading(true);

    try {
      await createStudent("link", parent.id);
    } catch (error) {
      console.error(error);

      alert(error instanceof Error ? error.message : tx("Failed to link parent"));
    } finally {
      setLoading(false);
    }
  }

  // =========================
  // Create new parent
  // =========================

  async function createNewParent() {
    setShowParentChoice(false);

    setLoading(true);

    try {
      await createStudent("create");
    } catch (error) {
      console.error(error);

      alert(error instanceof Error ? error.message : tx("Failed to create parent"));
    } finally {
      setLoading(false);
    }
  }

  // =========================
  // Reset form
  // =========================

  function resetForm() {
    setAdmissionNumber("");
    setFirstName("");
    setMiddleName("");
    setLastName("");
    setDateOfBirth("");
    setGender("");
    setNationality("");
    setNationalId("");
    setPhoto("");
    setPhone("");
    setEmail("");
    setAddress("");
    setCity("");
    setNotes("");

    setParentName("");
    setParentPhone("");

    setClassId("");

    setEditingId(null);

    setParentMatches([]);

    setShowParentChoice(false);

    setShowForm(false);
    setGradeOneAdmission(false);
  }

  function openCreateForm(defaultClassId = "", isGradeOneAdmission = false) {
    resetForm();
    setClassId(defaultClassId);
    setGradeOneAdmission(isGradeOneAdmission);
    setShowForm(true);
  }

  // =========================
  // Start editing
  // =========================

  function startEdit(student: Student) {
    const parts = student.name.trim().split(/\s+/);

    const first = parts[0] ?? "";

    const last = parts.length > 1 ? parts[parts.length - 1] : "";

    const middle = parts.length > 2 ? parts.slice(1, -1).join(" ") : "";

    setEditingId(student.id);

    setFirstName(first);

    setMiddleName(middle);

    setLastName(last);

    setParentPhone(student.parentPhone);

    setClassId(student.classId);

    setShowForm(true);
  }

  // =========================
  // Update student
  // =========================

  async function updateStudent() {
    if (!editingId) {
      return;
    }

    if (!firstName.trim()) {
      alert(tx("First name is required."));
      return;
    }

    if (!middleName.trim()) {
      alert(tx("Middle name is required."));
      return;
    }

    if (!lastName.trim()) {
      alert(tx("Last name is required."));
      return;
    }

    if (!classId) {
      alert(tx("Please select a class."));
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`/api/students/${editingId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstName: firstName.trim(),

          middleName: middleName.trim(),

          lastName: lastName.trim(),

          classId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? tx("Failed to update student"));
      }

      resetForm();

      window.location.reload();
    } catch (error) {
      console.error(error);

      alert(
        error instanceof Error ? error.message : tx("Failed to update student"),
      );
    } finally {
      setLoading(false);
    }
  }

  // =========================
  // Delete student
  // =========================

  async function deleteStudent(id: string) {
    const confirmed = window.confirm(
      tx("Are you sure you want to delete this student?"),
    );

    if (!confirmed) {
      return;
    }

    try {
      const response = await fetch(`/api/students/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? tx("Failed to delete student"));
      }

      window.location.reload();
    } catch (error) {
      console.error(error);

      alert(
        error instanceof Error ? error.message : tx("Failed to delete student"),
      );
    }
  }

  // =========================
  // Filter students
  // =========================

  const filteredStudents = students.filter((student) => {
    const searchValue = search.trim().toLowerCase();

    const matchesSearch =
      !searchValue ||
      student.name.toLowerCase().includes(searchValue) ||
      student.parentName.toLowerCase().includes(searchValue) ||
      student.parentPhone.toLowerCase().includes(searchValue);

    const matchesClass = !filterClassId || student.classId === filterClassId;

    return matchesSearch && matchesClass;
  });

  return (
    <section dir={direction} className="space-y-6">
      {/* ================================= */}
      {/* Header */}
      {/* ================================= */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{tx('Students')}</h2>

          <p className="mt-1 text-sm text-slate-500">
            {students.length} {students.length === 1 ? tx("student") : tx("students")} {tx("registered")}
          </p>
          <p className="mt-2 inline-flex items-center rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            {tx("Active academic year:")} {academicYearName}
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <button
            type="button"
            onClick={() => openCreateForm()}
            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 sm:w-auto"
          >
            + {tx("Add Student")}
          </button>

          <button
            type="button"
            onClick={() => openCreateForm(gradeOneClass?.id ?? "", true)}
            className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 sm:w-auto"
          >
            {tx('New Grade 1 Admission')}
          </button>

          <button
            type="button"
            onClick={() => {
              setImportDefaultClassName(undefined);
              setShowImport(true);
            }}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 shadow-sm transition hover:bg-slate-50 dark:hover:bg-slate-800 sm:w-auto"
          >
            {tx('Import CSV')}
          </button>

          <button
            type="button"
            onClick={() => {
              setImportDefaultClassName(gradeOneClass?.name ?? "ola");
              setShowImport(true);
            }}
            className="w-full rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 shadow-sm transition hover:bg-emerald-100 sm:w-auto"
          >
            {tx('Grade 1 CSV')}
          </button>
        </div>
      </div>

      {/* ================================= */}
      {/* Search / Filter */}
      {/* ================================= */}

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm sm:flex-row">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            ⌕
          </span>

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tx("Search students...")}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-2.5 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <select
          value={filterClassId}
          onChange={(e) => setFilterClassId(e.target.value)}
          className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100 sm:w-56"
        >
          <option value="">{tx('All classes')}</option>

          {classes.map((schoolClass) => (
            <option key={schoolClass.id} value={schoolClass.id}>
              {schoolClass.name} — {tx("Grade")} {schoolClass.gradeLevel}
            </option>
          ))}
        </select>
      </div>

      {/* ================================= */}
      {/* Students */}
      {/* ================================= */}

      <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        {/* Desktop table */}

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50">
                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {tx("Student")}
                </th>

                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {tx("Parent")}
                </th>

                <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {tx('Class')}
                </th>

                <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {tx('Actions')}
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-12 text-center">
                    <p className="font-medium text-slate-700">
                      {tx('No students found')}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      {tx('Try changing your search or filter.')}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr
                    key={student.id}
                    className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 font-semibold text-blue-600">
                          {student.name.charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <p className="font-semibold text-slate-900">
                            {student.name}
                          </p>

                          <p className="text-xs text-slate-500">
                            {tx("ID:")} {student.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-slate-700">
                        {student.parentName}
                      </p>

                      <p className="mt-0.5 text-xs text-slate-500">
                        {student.parentPhone}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-600">
                        {student.className}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(student)}
                          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                        >
                          {tx('Edit')}
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteStudent(student.id)}
                          className="rounded-lg border border-red-100 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-600 transition hover:bg-red-100"
                        >
                          {tx('Delete')}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}

        <div className="divide-y divide-slate-100 md:hidden">
          {filteredStudents.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="font-medium text-slate-700">{tx('No students found')}</p>

              <p className="mt-1 text-sm text-slate-500">
                {tx('Try changing your search or filter.')}
              </p>
            </div>
          ) : (
            filteredStudents.map((student) => (
              <div key={student.id} className="p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-50 font-semibold text-blue-600">
                    {student.name.charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="break-words font-semibold text-slate-900">
                      {student.name}
                    </p>

                    <p className="mt-0.5 text-xs text-slate-500">
                      {tx("ID:")} <span className="break-all">{student.id}</span>
                    </p>

                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs font-medium text-slate-400">
                          Parent
                        </p>

                        <p className="mt-0.5 break-words text-sm text-slate-700">
                          {student.parentName}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-slate-400">
                          {tx('Class')}
                        </p>

                        <span className="mt-0.5 inline-flex max-w-full whitespace-normal break-words rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-600">
                          <span className="break-words">{student.className}</span>
                        </span>
                      </div>
                    </div>

                    <div className="mt-3">
                      <p className="text-xs font-medium text-slate-400">
                        {tx('Parent phone')}
                      </p>

                      <p className="mt-0.5 text-sm text-slate-700">
                        {student.parentPhone}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(student)}
                    className="flex-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                  >
                    {tx('Edit')}
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteStudent(student.id)}
                    className="flex-1 rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100"
                  >
                    {tx('Delete')}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ================================= */}
      {/* Student Modal */}
      {/* ================================= */}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 sm:items-center sm:p-4">
          <div className="flex max-h-[95vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white dark:bg-slate-900 shadow-2xl sm:max-w-3xl sm:rounded-2xl">
            {/* Modal header */}

            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? tx("Edit Student") : gradeOneAdmission ? tx("New Grade 1 Admission") : tx("Add Student")}
                </h2>

                <p className="mt-0.5 text-sm text-slate-500">
                  {editingId
                    ? tx("Update student information.")
                    : tx("Add a new student to your school.")}
                </p>
              </div>

              <button
                type="button"
                onClick={resetForm}
                disabled={loading}
                aria-label={tx("Close")}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-xl text-slate-400 transition hover:bg-slate-100 dark:bg-slate-800 hover:text-slate-700"
              >
                ×
              </button>
            </div>

            {/* Modal body */}

            <div className="overflow-y-auto px-5 py-5 sm:px-6">
              <div className="space-y-6">
                {/* Student information */}

                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {tx('Student Information')}
                  </h3>

                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    {!editingId && (
                      <Field label={tx("Admission number")} required>
                        <input
                          value={admissionNumber}
                          onChange={(e) => setAdmissionNumber(e.target.value)}
                          placeholder={tx("e.g. ADM-001")}
                          className={inputClass}
                        />
                      </Field>
                    )}

                    <Field label={tx("First name")} required>
                      <input
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder={tx("First name")}
                        className={inputClass}
                      />
                    </Field>

                    <Field label={tx("Middle name")} required>
                      <input
                        value={middleName}
                        onChange={(e) => setMiddleName(e.target.value)}
                        placeholder={tx("Middle name")}
                        className={inputClass}
                      />
                    </Field>

                    <Field label={tx("Last name")} required>
                      <input
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder={tx("Last name")}
                        className={inputClass}
                      />
                    </Field>

                    {!editingId && (
                      <>
                        <Field label={tx("Date of birth")} required>
                          <input
                            type="date"
                            value={dateOfBirth}
                            onChange={(e) => setDateOfBirth(e.target.value)}
                            className={inputClass}
                          />
                        </Field>

                        <Field label={tx("Gender")} required>
                          <select
                            value={gender}
                            onChange={(e) => setGender(e.target.value)}
                            className={inputClass}
                          >
                            <option value="">{tx('Select gender')}</option>

                            <option value="male">{tx('Male')}</option>

                            <option value="female">{tx('Female')}</option>

                            <option value="other">{tx('Other')}</option>
                          </select>
                        </Field>

                        <Field label={tx("Nationality")} required>
                          <input
                            value={nationality}
                            onChange={(e) => setNationality(e.target.value)}
                            placeholder={tx("Nationality")}
                            className={inputClass}
                          />
                        </Field>

                        <Field label={tx("National ID")}>
                          <input
                            value={nationalId}
                            onChange={(e) => setNationalId(e.target.value)}
                            placeholder={tx("Optional")}
                            className={inputClass}
                          />
                        </Field>

                        <Field label={tx("Student phone")} required>
                          <input
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder={tx("Phone number")}
                            className={inputClass}
                          />
                        </Field>

                        <Field label={tx("Email")}>
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder={tx("Optional")}
                            className={inputClass}
                          />
                        </Field>

                        <Field label={tx("City")} required>
                          <input
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            placeholder={tx("City")}
                            className={inputClass}
                          />
                        </Field>

                        <Field label={tx("Address")} required>
                          <input
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            placeholder={tx("Address")}
                            className={inputClass}
                          />
                        </Field>

                        <Field label={tx("Photo URL")}>
                          <input
                            value={photo}
                            onChange={(e) => setPhoto(e.target.value)}
                            placeholder={tx("Optional")}
                            className={inputClass}
                          />
                        </Field>
                      </>
                    )}
                  </div>
                </div>

                {/* Enrollment */}

                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {tx('Enrollment')}
                  </h3>

                  <div className="mt-3">
                    <Field label={tx("Class")} required>
                      <select
                        value={classId}
                        onChange={(e) => setClassId(e.target.value)}
                        className={inputClass}
                      >
                        <option value="">{tx('Select class')}</option>

                        {classes.map((schoolClass) => (
                          <option key={schoolClass.id} value={schoolClass.id}>
                            {schoolClass.name} — {tx("Grade")} {schoolClass.gradeLevel}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                </div>

                {/*                 {tx("Parent")} */}

                {!editingId && (
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {tx('Parent Information')}
                    </h3>

                    <div className="mt-3 grid gap-4 sm:grid-cols-2">
                      <Field label={tx("Parent name")} required>
                        <input
                          value={parentName}
                          onChange={(e) => setParentName(e.target.value)}
                          placeholder={tx("Parent name")}
                          className={inputClass}
                        />
                      </Field>

                      <Field label={tx("Parent phone")} required>
                        <input
                          value={parentPhone}
                          onChange={(e) => setParentPhone(e.target.value)}
                          placeholder={tx("Parent phone")}
                          className={inputClass}
                        />
                      </Field>
                    </div>
                  </div>
                )}

                {/* Notes */}

                {!editingId && (
                  <Field label={tx("Notes")}>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={3}
                      placeholder={tx("Additional notes...")}
                      className={inputClass}
                    />
                  </Field>
                )}
              </div>
            </div>

            {/* Modal footer */}

            <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
              <button
                type="button"
                onClick={resetForm}
                disabled={loading}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 transition hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 sm:w-auto"
              >
                {tx('Cancel')}
              </button>

              <button
                type="button"
                onClick={editingId ? updateStudent : checkParent}
                disabled={loading}
                className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {loading
                  ? editingId
                    ? tx("Updating...")
                    : tx("Checking...")
                  : editingId
                    ? tx("Update Student")
                    : tx("Add Student")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================= */}
      {/* Parent Choice Modal */}
      {/* ================================= */}

      {showParentChoice && (
        <div className="fixed inset-0 z-60 flex items-end justify-center bg-slate-900/40 p-0 sm:items-center sm:p-4">
          <div className="w-full rounded-t-2xl bg-white dark:bg-slate-900 p-5 shadow-2xl sm:max-w-lg sm:rounded-2xl sm:p-6">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {tx('Existing parent found')}
                </h3>

                <p className="mt-1 text-sm leading-5 text-slate-500">
                  {tx("A parent with this name already exists. Choose whether to link the student to an existing parent or create a new one.")}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowParentChoice(false)}
                disabled={loading}
                aria-label={tx("Close")}
                className="ml-4 text-xl text-slate-400 hover:text-slate-700"
              >
                ×
              </button>
            </div>

            <div className="mt-5 space-y-3">
              {parentMatches.map((parent) => (
                <div
                  key={parent.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">
                      {parent.name}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      {parent.phone}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => linkParent(parent)}
                    disabled={loading}
                    className="shrink-0 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                  >
                    {tx('Link')}
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={createNewParent}
                disabled={loading}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 transition hover:bg-slate-50"
              >
                {tx('Create New Parent')}
              </button>

              <button
                type="button"
                onClick={() => setShowParentChoice(false)}
                disabled={loading}
                className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                {tx('Cancel')}
              </button>
            </div>
          </div>
        </div>
      )}


      {showImport && (
        <StudentImport
          defaultClassName={importDefaultClassName}
          onClose={() => setShowImport(false)}
          onImported={() => {
            setShowImport(false);
            window.location.reload();
          }}
        />
      )}
    </section>
  );
}

// =================================
// Reusable field
// =================================

function Field({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}

        {required && <span className="ml-1 text-blue-600">*</span>}
      </label>

      {children}
    </div>
  );
}

// =================================
// Standard input
// =================================

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500 dark:focus:ring-blue-950";
