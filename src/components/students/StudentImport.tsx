// "use client"

// import { useRef, useState } from "react"

// type ImportError = {
//     row?: number
//     field?: string
//     message: string
// }

// type ValidStudent = {
//     row: number
//     admissionNumber: string
//     name: string
//     className: string
//     parentName: string
// }

// type ValidationResult = {
//     totalRows: number
//     validRows: number
//     invalidRows: number
//     createdParents?: number
//     reusedParents?: number
//     validStudents?: ValidStudent[]
//     errors?: ImportError[]
// }

// type Props = {
//     onClose: () => void
//     onImported: () => void
//     defaultClassName?: string
// }

// export default function StudentImport({
//     onClose,
//     onImported,
//     defaultClassName,
// }: Props) {
//     const fileInputRef =
//         useRef<HTMLInputElement>(null)

//     const [file, setFile] =
//         useState<File | null>(null)

//     const [loading, setLoading] =
//         useState(false)

//     const [mode, setMode] =
//         useState<"select" | "preview" | "success">(
//             "select",
//         )

//     const [result, setResult] =
//         useState<ValidationResult | null>(null)

//     const [error, setError] =
//         useState("")

//     // =========================
//     // Select file
//     // =========================

//     function handleFileChange(
//         selectedFile?: File,
//     ) {
//         setError("")
//         setResult(null)

//         if (!selectedFile) {
//             return
//         }

//         if (
//             !selectedFile.name
//                 .toLowerCase()
//                 .endsWith(".csv")
//         ) {
//             setError(
//                 "Please select a CSV file.",
//             )
//             return
//         }

//         setFile(selectedFile)
//     }

//     // =========================
//     // Validate CSV
//     // =========================

//     async function validateFile() {
//         if (!file) {
//             setError(
//                 "Please select a CSV file first.",
//             )
//             return
//         }

//         setLoading(true)
//         setError("")

//         try {
//             const formData =
//                 new FormData()

//             formData.append(
//                 "file",
//                 file,
//             )

//             formData.append(
//                 "mode",
//                 "validate",
//             )
//             if (defaultClassName) {
//                 formData.append("defaultClassName", defaultClassName)
//             }

//             const response =
//                 await fetch(
//                     "/api/students/import",
//                     {
//                         method: "POST",
//                         body: formData,
//                     },
//                 )

//             const data =
//                 await response.json()

//             if (!response.ok) {
//                 throw new Error(
//                     data.error ??
//                         "Failed to validate CSV.",
//                 )
//             }

//             setResult(data)
//             setMode("preview")
//         } catch (error) {
//             console.error(error)

//             setError(
//                 error instanceof Error
//                     ? error.message
//                     : "Failed to validate CSV.",
//             )
//         } finally {
//             setLoading(false)
//         }
//     }

//     // =========================
//     // Import CSV
//     // =========================

//     async function importFile() {
//         if (!file || !result) {
//             return
//         }

//         if (result.invalidRows > 0) {
//             setError(
//                 "The CSV contains invalid rows. Fix them before importing.",
//             )
//             return
//         }

//         setLoading(true)
//         setError("")

//         try {
//             const formData =
//                 new FormData()

//             formData.append(
//                 "file",
//                 file,
//             )

//             formData.append(
//                 "mode",
//                 "import",
//             )
//             if (defaultClassName) {
//                 formData.append("defaultClassName", defaultClassName)
//             }

//             const response =
//                 await fetch(
//                     "/api/students/import",
//                     {
//                         method: "POST",
//                         body: formData,
//                     },
//                 )

//             const data =
//                 await response.json()

//             if (!response.ok) {
//                 throw new Error(
//                     data.error ??
//                         "Failed to import students.",
//                 )
//             }

//             setResult((previous) => ({
//                 ...(previous ?? {
//                     totalRows: 0,
//                     validRows: 0,
//                     invalidRows: 0,
//                 }),
//                 ...data,
//             }))

//             setMode("success")
//         } catch (error) {
//             console.error(error)

//             setError(
//                 error instanceof Error
//                     ? error.message
//                     : "Failed to import students.",
//             )
//         } finally {
//             setLoading(false)
//         }
//     }

//     // =========================
//     // Reset
//     // =========================

//     function chooseAnotherFile() {
//         setFile(null)
//         setResult(null)
//         setError("")
//         setMode("select")

//         if (fileInputRef.current) {
//             fileInputRef.current.value =
//                 ""
//         }
//     }

//     // =========================
//     // UI
//     // =========================

//     return (
//         <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-900/40 p-0 sm:items-center sm:p-4">

//             <div className="flex max-h-[95vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:max-w-4xl sm:rounded-2xl">

//                 {/* Header */}

//                 <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">

//                     <div className="min-w-0">
//                         <h2 className="text-lg font-bold text-slate-900">
//                             {defaultClassName ? "Grade 1 Student Admission — CSV" : "Import Students"}
//                         </h2>

//                         <p className="mt-0.5 text-sm text-slate-500">
//                             {defaultClassName
//                                 ? `Imports into ${defaultClassName} by default when className is blank. A className supplied in the CSV remains editable and is respected.`
//                                 : "Import multiple students from a CSV file."}
//                         </p>
//                     </div>

//                     <button
//                         type="button"
//                         onClick={onClose}
//                         disabled={loading}
//                         className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
//                     >
//                         ×
//                     </button>

//                 </div>

//                 {/* Body */}

//                 <div className="overflow-y-auto px-5 py-5 sm:px-6">

//                     {mode === "select" && (
//                         <div className="space-y-5">

//                             {/* Drop zone */}

//                             <button
//                                 type="button"
//                                 onClick={() =>
//                                     fileInputRef.current?.click()
//                                 }
//                                 className="flex min-h-52 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-5 text-center transition hover:border-blue-300 hover:bg-blue-50/30"
//                             >

//                                 <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-xl text-blue-600">
//                                     ↑
//                                 </div>

//                                 <p className="mt-4 text-sm font-semibold text-slate-900">
//                                     Choose a CSV file
//                                 </p>

//                                 <p className="mt-1 text-sm text-slate-500">
//                                     Click here to browse your files
//                                 </p>

//                                 <p className="mt-2 text-xs text-slate-400">
//                                     CSV files only · Maximum 5 MB
//                                 </p>

//                             </button>

//                             <input
//                                 ref={fileInputRef}
//                                 type="file"
//                                 accept=".csv,text/csv"
//                                 className="hidden"
//                                 onChange={(e) =>
//                                     handleFileChange(
//                                         e.target.files?.[0],
//                                     )
//                                 }
//                             />

//                             {/* Selected file */}

//                             {file && (
//                                 <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">

//                                     <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-sm font-bold text-blue-600">
//                                         CSV
//                                     </div>

//                                     <div className="min-w-0 flex-1">

//                                         <p className="truncate text-sm font-semibold text-slate-900">
//                                             {file.name}
//                                         </p>

//                                         <p className="mt-0.5 text-xs text-slate-500">
//                                             {formatFileSize(
//                                                 file.size,
//                                             )}
//                                         </p>

//                                     </div>

//                                     <button
//                                         type="button"
//                                         onClick={
//                                             chooseAnotherFile
//                                         }
//                                         className="text-sm font-medium text-slate-500 hover:text-slate-900"
//                                     >
//                                         Change
//                                     </button>

//                                 </div>
//                             )}

//                             {/* CSV structure */}

//                             <div className="rounded-xl border border-slate-200 bg-white p-4">

//                                 <p className="text-sm font-semibold text-slate-900">
//                                     Required CSV structure
//                                 </p>

//                                 <p className="mt-1 text-xs leading-5 text-slate-500">
//                                     Your CSV should contain the student, parent and class fields expected by the import API.
//                                 </p>

//                                 <div className="mt-3 overflow-x-auto rounded-lg bg-slate-50 p-3">
//                                     <code className="whitespace-nowrap text-xs text-slate-600">
//                                         admissionNumber,
//                                         firstName,
//                                         middleName,
//                                         lastName,
//                                         dateOfBirth,
//                                         gender,
//                                         nationality,
//                                         nationalId,
//                                         photo,
//                                         phone,
//                                         email,
//                                         address,
//                                         city,
//                                         parentName,
//                                         parentPhone,
//                                         className,
//                                         notes
//                                     </code>
//                                 </div>

//                             </div>

//                             {error && (
//                                 <ErrorMessage
//                                     message={error}
//                                 />
//                             )}

//                         </div>
//                     )}

//                     {mode === "preview" &&
//                         result && (
//                             <Preview result={result} />
//                         )}

//                     {mode === "success" &&
//                         result && (
//                             <Success
//                                 result={result}
//                             />
//                         )}

//                 </div>

//                 {/* Footer */}

//                 <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">

//                     {mode === "select" && (
//                         <>
//                             <button
//                                 type="button"
//                                 onClick={onClose}
//                                 disabled={loading}
//                                 className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
//                             >
//                                 Cancel
//                             </button>

//                             <button
//                                 type="button"
//                                 onClick={
//                                     validateFile
//                                 }
//                                 disabled={
//                                     loading ||
//                                     !file
//                                 }
//                                 className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
//                             >
//                                 {loading
//                                     ? "Validating..."
//                                     : "Validate CSV"}
//                             </button>
//                         </>
//                     )}

//                     {mode === "preview" &&
//                         result && (
//                             <>
//                                 <button
//                                     type="button"
//                                     onClick={
//                                         chooseAnotherFile
//                                     }
//                                     disabled={
//                                         loading
//                                     }
//                                     className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
//                                 >
//                                     Choose another
//                                 </button>

//                                 <button
//                                     type="button"
//                                     onClick={
//                                         importFile
//                                     }
//                                     disabled={
//                                         loading ||
//                                         result.invalidRows >
//                                             0 ||
//                                         result.validRows ===
//                                             0
//                                     }
//                                     className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
//                                 >
//                                     {loading
//                                         ? "Importing..."
//                                         : `Import ${result.validRows} Students`}
//                                 </button>
//                             </>
//                         )}

//                     {mode === "success" && (
//                         <button
//                             type="button"
//                             onClick={() => {
//                                 onImported()
//                             }}
//                             className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 sm:w-auto"
//                         >
//                             Done
//                         </button>
//                     )}

//                 </div>

//             </div>
//         </div>
//     )
// }

// // =================================
// // Preview
// // =================================

// function Preview({ result }: { result: ValidationResult }) {
//     return (
//         <div className="space-y-5">

//             {/* Summary */}

//             <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

//                 <Stat
//                     label="Total rows"
//                     value={result.totalRows}
//                 />

//                 <Stat
//                     label="Valid"
//                     value={result.validRows}
//                     positive
//                 />

//                 <Stat
//                     label="Invalid"
//                     value={result.invalidRows}
//                     negative
//                 />

//                 <Stat
//                     label="New parents"
//                     value={
//                         result.createdParents ??
//                         0
//                     }
//                 />

//             </div>

//             {/* Status */}

//             {result.invalidRows > 0 ? (
//                 <div className="rounded-xl border border-red-100 bg-red-50 p-4">

//                     <p className="text-sm font-semibold text-red-700">
//                         Import cannot continue
//                     </p>

//                     <p className="mt-1 text-sm leading-5 text-red-600">
//                         Fix the invalid rows in your CSV and validate the file again.
//                     </p>

//                 </div>
//             ) : (
//                 <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">

//                     <p className="text-sm font-semibold text-blue-700">
//                         CSV is ready to import
//                     </p>

//                     <p className="mt-1 text-sm leading-5 text-blue-600">
//                         All rows passed validation.
//                     </p>

//                 </div>
//             )}

//             {/* Errors */}

//             {result.errors &&
//                 result.errors.length > 0 && (
//                     <div>

//                         <h3 className="text-sm font-semibold text-slate-900">
//                             Validation errors
//                         </h3>

//                         <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">

//                             <div className="max-h-72 overflow-y-auto">

//                                 {result.errors.map(
//                                     (
//                                         item,
//                                         index,
//                                     ) => (
//                                         <div
//                                             key={`${item.row ?? "unknown"}-${index}`}
//                                             className="border-b border-slate-100 p-3 last:border-0"
//                                         >

//                                             <div className="flex gap-3">

//                                                 <span className="shrink-0 rounded-md bg-red-50 px-2 py-1 text-xs font-semibold text-red-600">
//                                                     {item.row
//                                                         ? `Row ${item.row}`
//                                                         : "CSV"}
//                                                 </span>

//                                                 <div className="min-w-0">

//                                                     {item.field && (
//                                                         <p className="text-xs font-semibold text-slate-700">
//                                                             {
//                                                                 item.field
//                                                             }
//                                                         </p>
//                                                     )}

//                                                     <p className="mt-0.5 break-words text-sm text-slate-600">
//                                                         {
//                                                             item.message
//                                                         }
//                                                     </p>

//                                                 </div>

//                                             </div>

//                                         </div>
//                                     ),
//                                 )}

//                             </div>

//                         </div>

//                     </div>
//                 )}

//             {/* Valid rows */}

//             {result.validRows > 0 &&
//                 result.validStudents &&
//                 result.validStudents.length > 0 && (
//                     <div>

//                         <div className="flex items-center justify-between">

//                             <h3 className="text-sm font-semibold text-slate-900">
//                                 Valid students
//                             </h3>

//                             <span className="text-xs text-slate-500">
//                                 Showing{" "}
//                                 {
//                                     result.validStudents
//                                         .length
//                                 }
//                             </span>

//                         </div>

//                         <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">

//                             <div className="max-h-72 overflow-auto">

//                                 <table className="w-full border-collapse text-left">

//                                     <thead className="sticky top-0 bg-slate-50">

//                                         <tr className="border-b border-slate-200">

//                                             <th className="px-3 py-3 text-xs font-semibold text-slate-500">
//                                                 Row
//                                             </th>

//                                             <th className="px-3 py-3 text-xs font-semibold text-slate-500">
//                                                 Student
//                                             </th>

//                                             <th className="px-3 py-3 text-xs font-semibold text-slate-500">
//                                                 Class
//                                             </th>

//                                             <th className="px-3 py-3 text-xs font-semibold text-slate-500">
//                                                 Parent
//                                             </th>

//                                         </tr>

//                                     </thead>

//                                     <tbody>

//                                         {result.validStudents.map(
//                                             (
//                                                 student,
//                                             ) => (
//                                                 <tr
//                                                     key={
//                                                         student.row
//                                                     }
//                                                     className="border-b border-slate-100 last:border-0"
//                                                 >

//                                                     <td className="px-3 py-3 text-xs text-slate-500">
//                                                         {
//                                                             student.row
//                                                         }
//                                                     </td>

//                                                     <td className="px-3 py-3">

//                                                         <p className="text-sm font-medium text-slate-900">
//                                                             {
//                                                                 student.name
//                                                             }
//                                                         </p>

//                                                         <p className="text-xs text-slate-500">
//                                                             {
//                                                                 student.admissionNumber
//                                                             }
//                                                         </p>

//                                                     </td>

//                                                     <td className="px-3 py-3 text-sm text-slate-700">
//                                                         {
//                                                             student.className
//                                                         }
//                                                     </td>

//                                                     <td className="px-3 py-3 text-sm text-slate-700">
//                                                         {
//                                                             student.parentName
//                                                         }
//                                                     </td>

//                                                 </tr>
//                                             ),
//                                         )}

//                                     </tbody>

//                                 </table>

//                             </div>

//                         </div>

//                     </div>
//                 )}

//         </div>
//     )
// }

// // =================================
// // Success
// // =================================

// function Success({
//     result,
// }: {
//     result: ValidationResult
// }) {
//     return (
//         <div className="flex min-h-80 flex-col items-center justify-center text-center">

//             <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-2xl font-bold text-blue-600">
//                 ✓
//             </div>

//             <h3 className="mt-5 text-xl font-bold text-slate-900">
//                 Import completed
//             </h3>

//             <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
//                 The students have been successfully imported into the school system.
//             </p>

//             <div className="mt-6 grid w-full max-w-sm grid-cols-2 gap-3">

//                 <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
//                     <p className="text-2xl font-bold text-slate-900">
//                         {result.validRows}
//                     </p>

//                     <p className="mt-1 text-xs text-slate-500">
//                         Students imported
//                     </p>
//                 </div>

//                 <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
//                     <p className="text-2xl font-bold text-slate-900">
//                         {result.createdParents ??
//                             0}
//                     </p>

//                     <p className="mt-1 text-xs text-slate-500">
//                         New parents
//                     </p>
//                 </div>

//             </div>

//         </div>
//     )
// }

// // =================================
// // Stat
// // =================================

// function Stat({
//     label,
//     value,
//     positive = false,
//     negative = false,
// }: {
//     label: string
//     value: number
//     positive?: boolean
//     negative?: boolean
// }) {
//     let valueClass =
//         "text-slate-900"

//     if (positive) {
//         valueClass =
//             "text-blue-600"
//     }

//     if (negative) {
//         valueClass =
//             "text-red-600"
//     }

//     return (
//         <div className="rounded-xl border border-slate-200 bg-white p-4">

//             <p className="text-xs font-medium text-slate-500">
//                 {label}
//             </p>

//             <p
//                 className={`mt-1 text-2xl font-bold ${valueClass}`}
//             >
//                 {value}
//             </p>

//         </div>
//     )
// }

// // =================================
// // Error
// // =================================

// function ErrorMessage({
//     message,
// }: {
//     message: string
// }) {
//     return (
//         <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
//             {message}
//         </div>
//     )
// }

// // =================================
// // File size
// // =================================

// function formatFileSize(
//     bytes: number,
// ) {
//     if (bytes < 1024) {
//         return `${bytes} B`
//     }

//     if (bytes < 1024 * 1024) {
//         return `${(
//             bytes / 1024
//         ).toFixed(1)} KB`
//     }

//     return `${(
//         bytes /
//         (1024 * 1024)
//     ).toFixed(1)} MB`
// }



"use client"

import { useRef, useState } from "react"
import { useLanguage } from "@/components/providers/LanguageProvider"

type ImportError = {
    row?: number
    message: string
    suggestion?: string
}

type ValidStudent = {
    row: number
    admissionNumber: string
    name: string
    className: string
    parentName: string
}

type ValidationResult = {
    totalRows: number
    validRows: number
    invalidRows: number
    validStudents?: ValidStudent[]
    errors?: ImportError[]
}

type ProgressState = {
    totalRows: number
    processed: number
    importedStudents: number
    failedStudents: number
    progress: number
    successRate: number
}

type SuccessfulRow = {
    row: number
    name: string
    admissionNumber: string
    className: string
}

type FailedRow = {
    row: number
    stage: string
    errors: string[]
    suggestion?: string
}

type CompletionResult = {
    totalRows: number
    importedStudents: number
    failedStudents: number
    createdParents: number
    reusedParents: number
    successRate: number
    failureRate: number
    academicYear?: {
        id: string
        name: string
    }
}

type StreamEvent = {
    type: string
    [key: string]: unknown
}

type Props = {
    onClose: () => void
    onImported: () => void
    defaultClassName?: string
}

const CSV_COLUMNS = [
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
]

const translations: Record<string, Record<string, string>> = {
    en: {
        title: "Import Students",
        gradeTitle: "Grade 1 Student Admission",
        subtitle: "Import student records from a CSV file.",
        gradeSubtitle: "Blank class names will use the selected default class.",
        chooseFile: "Choose a CSV file",
        dragFile: "Drag and drop your CSV file here, or browse",
        fileLimit: "CSV files only · Maximum 5 MB · Up to 5,000 records",
        selectedFile: "Selected file",
        change: "Change",
        cancel: "Cancel",
        validate: "Validate CSV",
        validating: "Validating...",
        totalRows: "Total records",
        valid: "Ready to import",
        invalid: "Excluded records",
        newParents: "New parents",
        validationTitle: "Validation report",
        validationReady: "The valid records can be imported.",
        validationPartial: "Some records have errors. They will be excluded while valid records are imported.",
        validationEmpty: "There are no valid records to import.",
        validStudents: "Valid students",
        row: "Row",
        student: "Student",
        class: "Class",
        parent: "Parent",
        showing: "Showing",
        import: "Import",
        importing: "Importing...",
        help: "CSV import guide",
        helpStep1: "Prepare your spreadsheet and use the column names shown below.",
        helpStep2: "Required fields must contain values. Optional fields can be left blank.",
        helpStep3: "Save or export the spreadsheet as CSV UTF-8.",
        helpStep4: "Select the file and validate it before importing.",
        helpStep5: "Review the report. Invalid records are excluded; valid records continue.",
        required: "Required columns",
        optional: "Optional columns",
        admissionHelp: "admissionNumber is optional. If blank, the system generates a unique number. If supplied, it is preserved as entered.",
        downloadTemplate: "Download CSV template",
        progressTitle: "Import in progress",
        processed: "Processed",
        successful: "Successful",
        failed: "Failed",
        successRate: "Success rate",
        completionTitle: "Import report",
        completed: "Import completed",
        partialCompleted: "Import completed with errors",
        allFailed: "No students were saved",
        saved: "Students saved",
        failedRecords: "Failed records",
        parentCreated: "Parents created",
        parentReused: "Existing parents reused",
        successDetails: "Successfully saved students",
        failureDetails: "Failed records and reasons",
        stageValidation: "Validation",
        stageDatabase: "Database",
        solution: "Suggested solution",
        done: "Done",
        close: "Close",
        interruptedTitle: "Connection interrupted",
        interruptedMessage: "The server connection ended before a final report was received. Some students may already have been saved. Do not upload this file again until you check the students list.",
        noRetry: "Automatic retry is disabled to avoid duplicate student records.",
        error: "Error",
        tryAgainValidation: "Correct the listed problems in the CSV, then select the file and validate it again.",
        requiredMissing: "Required information is missing.",
        fileRequired: "Select a CSV file first.",
        csvOnly: "Please select a CSV file.",
        failedValidation: "Failed to validate the CSV file.",
        noStream: "The server did not provide a progress stream.",
        unknownError: "An unexpected error occurred.",
        generatedNumber: "Generated during import",
    },
    ar: {
        title: "استيراد الطلاب",
        gradeTitle: "قبول طلاب الصف الأول",
        subtitle: "استيراد سجلات الطلاب من ملف CSV.",
        gradeSubtitle: "إذا كان اسم الصف فارغًا فسيُستخدم الصف المحدد افتراضيًا.",
        chooseFile: "اختر ملف CSV",
        dragFile: "اسحب ملف CSV وأفلته هنا، أو تصفح الملفات",
        fileLimit: "ملفات CSV فقط · الحد الأقصى 5 ميجابايت · حتى 5000 سجل",
        selectedFile: "الملف المحدد",
        change: "تغيير",
        cancel: "إلغاء",
        validate: "فحص الملف",
        validating: "جارٍ الفحص...",
        totalRows: "إجمالي السجلات",
        valid: "جاهز للاستيراد",
        invalid: "السجلات المستبعدة",
        newParents: "أولياء أمور جدد",
        validationTitle: "تقرير الفحص",
        validationReady: "يمكن استيراد السجلات السليمة.",
        validationPartial: "بعض السجلات تحتوي على أخطاء. سيتم استبعادها ومتابعة استيراد السجلات السليمة.",
        validationEmpty: "لا توجد سجلات سليمة للاستيراد.",
        validStudents: "الطلاب السليمون",
        row: "السطر",
        student: "الطالب",
        class: "الصف",
        parent: "ولي الأمر",
        showing: "عرض",
        import: "استيراد",
        importing: "جارٍ الاستيراد...",
        help: "دليل استيراد CSV",
        helpStep1: "جهّز جدول البيانات واستخدم أسماء الأعمدة الموضحة أدناه.",
        helpStep2: "يجب تعبئة الحقول المطلوبة. يمكن ترك الحقول الاختيارية فارغة.",
        helpStep3: "احفظ الجدول بصيغة CSV UTF-8.",
        helpStep4: "اختر الملف وافحصه قبل بدء الاستيراد.",
        helpStep5: "راجع التقرير. سيتم استبعاد السجلات غير السليمة ومتابعة السجلات السليمة.",
        required: "الأعمدة المطلوبة",
        optional: "الأعمدة الاختيارية",
        admissionHelp: "رقم القيد اختياري. إذا تركته فارغًا سينشئ النظام رقمًا فريدًا. وإذا أدخلته فسيُحفظ كما هو.",
        downloadTemplate: "تنزيل نموذج CSV",
        progressTitle: "الاستيراد جارٍ",
        processed: "تمت معالجته",
        successful: "ناجح",
        failed: "فاشل",
        successRate: "نسبة النجاح",
        completionTitle: "تقرير الاستيراد",
        completed: "اكتمل الاستيراد",
        partialCompleted: "اكتمل الاستيراد مع وجود أخطاء",
        allFailed: "لم يتم حفظ أي طالب",
        saved: "طلاب تم حفظهم",
        failedRecords: "سجلات فاشلة",
        parentCreated: "أولياء أمور تم إنشاؤهم",
        parentReused: "أولياء أمور موجودون تم ربطهم",
        successDetails: "الطلاب الذين تم حفظهم بنجاح",
        failureDetails: "السجلات الفاشلة وأسبابها",
        stageValidation: "الفحص",
        stageDatabase: "قاعدة البيانات",
        solution: "الحل المقترح",
        done: "إنهاء",
        close: "إغلاق",
        interruptedTitle: "انقطع الاتصال",
        interruptedMessage: "انتهى الاتصال بالخادم قبل استلام التقرير النهائي. ربما تم حفظ بعض الطلاب بالفعل. لا ترفع الملف مرة أخرى قبل مراجعة قائمة الطلاب.",
        noRetry: "تم تعطيل إعادة المحاولة التلقائية لتجنب تكرار سجلات الطلاب.",
        error: "خطأ",
        tryAgainValidation: "صحح المشكلات الموضحة في ملف CSV، ثم اختر الملف وافحصه مرة أخرى.",
        requiredMissing: "هناك بيانات مطلوبة ناقصة.",
        fileRequired: "اختر ملف CSV أولًا.",
        csvOnly: "يرجى اختيار ملف CSV.",
        failedValidation: "تعذر فحص ملف CSV.",
        noStream: "لم يرسل الخادم بيانات تقدم عملية الاستيراد.",
        unknownError: "حدث خطأ غير متوقع.",
        generatedNumber: "سيُنشأ أثناء الاستيراد",
    },
    fr: {
        title: "Importer des élèves",
        gradeTitle: "Admission des élèves de première année",
        subtitle: "Importer les dossiers des élèves depuis un fichier CSV.",
        gradeSubtitle: "Si la classe est vide, la classe sélectionnée sera utilisée.",
        chooseFile: "Choisir un fichier CSV",
        dragFile: "Déposez votre fichier CSV ici ou parcourez vos fichiers",
        fileLimit: "CSV uniquement · 5 Mo maximum · Jusqu’à 5 000 lignes",
        selectedFile: "Fichier sélectionné",
        change: "Modifier",
        cancel: "Annuler",
        validate: "Vérifier le CSV",
        validating: "Vérification...",
        totalRows: "Total des lignes",
        valid: "Prêtes à importer",
        invalid: "Lignes exclues",
        newParents: "Nouveaux parents",
        validationTitle: "Rapport de vérification",
        validationReady: "Les lignes valides peuvent être importées.",
        validationPartial: "Certaines lignes contiennent des erreurs. Elles seront exclues.",
        validationEmpty: "Aucune ligne valide à importer.",
        validStudents: "Élèves valides",
        row: "Ligne",
        student: "Élève",
        class: "Classe",
        parent: "Parent",
        showing: "Affichage",
        import: "Importer",
        importing: "Importation...",
        help: "Guide d’importation CSV",
        helpStep1: "Préparez votre tableau avec les noms de colonnes indiqués ci-dessous.",
        helpStep2: "Les champs obligatoires doivent être remplis. Les champs facultatifs peuvent rester vides.",
        helpStep3: "Enregistrez le tableau au format CSV UTF-8.",
        helpStep4: "Sélectionnez le fichier et vérifiez-le avant l’importation.",
        helpStep5: "Les lignes invalides seront exclues et les lignes valides seront importées.",
        required: "Colonnes obligatoires",
        optional: "Colonnes facultatives",
        admissionHelp: "admissionNumber est facultatif. S’il est vide, un numéro unique est généré. S’il est fourni, il est conservé tel quel.",
        downloadTemplate: "Télécharger le modèle CSV",
        progressTitle: "Importation en cours",
        processed: "Traitées",
        successful: "Réussies",
        failed: "Échouées",
        successRate: "Taux de réussite",
        completionTitle: "Rapport d’importation",
        completed: "Importation terminée",
        partialCompleted: "Importation terminée avec des erreurs",
        allFailed: "Aucun élève n’a été enregistré",
        saved: "Élèves enregistrés",
        failedRecords: "Lignes échouées",
        parentCreated: "Parents créés",
        parentReused: "Parents existants associés",
        successDetails: "Élèves enregistrés avec succès",
        failureDetails: "Lignes échouées et raisons",
        stageValidation: "Validation",
        stageDatabase: "Base de données",
        solution: "Solution proposée",
        done: "Terminer",
        close: "Fermer",
        interruptedTitle: "Connexion interrompue",
        interruptedMessage: "La connexion au serveur s’est terminée avant le rapport final. Certains élèves peuvent déjà être enregistrés. Vérifiez la liste des élèves avant de renvoyer ce fichier.",
        noRetry: "La nouvelle tentative automatique est désactivée pour éviter les doublons.",
        error: "Erreur",
        tryAgainValidation: "Corrigez les problèmes indiqués dans le CSV, puis vérifiez à nouveau le fichier.",
        requiredMissing: "Des informations obligatoires sont manquantes.",
        fileRequired: "Sélectionnez d’abord un fichier CSV.",
        csvOnly: "Veuillez sélectionner un fichier CSV.",
        failedValidation: "Impossible de vérifier le fichier CSV.",
        noStream: "Le serveur n’a pas fourni de flux de progression.",
        unknownError: "Une erreur inattendue s’est produite.",
        generatedNumber: "Généré pendant l’importation",
    },
}

export default function StudentImport({
    onClose,
    onImported,
    defaultClassName,
}: Props) {
    const { locale, direction } = useLanguage()
    const t = (key: string) =>
        translations[locale]?.[key] ??
        translations.en[key] ??
        key

    const fileInputRef = useRef<HTMLInputElement>(null)

    const [file, setFile] = useState<File | null>(null)
    const [loading, setLoading] = useState(false)
    const [dragging, setDragging] = useState(false)
    const [showHelp, setShowHelp] = useState(false)

    const [mode, setMode] = useState<
        "select" | "preview" | "importing" | "complete" | "interrupted"
    >("select")

    const [result, setResult] = useState<ValidationResult | null>(null)
    const [error, setError] = useState("")

    const [progress, setProgress] = useState<ProgressState>({
        totalRows: 0,
        processed: 0,
        importedStudents: 0,
        failedStudents: 0,
        progress: 0,
        successRate: 0,
    })

    const [successfulRows, setSuccessfulRows] = useState<SuccessfulRow[]>([])
    const [failedRows, setFailedRows] = useState<FailedRow[]>([])
    const [completion, setCompletion] = useState<CompletionResult | null>(null)

    function handleFileChange(selectedFile?: File) {
        setError("")
        setResult(null)

        if (!selectedFile) return

        if (!selectedFile.name.toLowerCase().endsWith(".csv")) {
            setError(t("csvOnly"))
            return
        }

        if (selectedFile.size > 5 * 1024 * 1024) {
            setError("The maximum file size is 5 MB.")
            return
        }

        setFile(selectedFile)
    }

    async function validateFile() {
        if (!file) {
            setError(t("fileRequired"))
            return
        }

        setLoading(true)
        setError("")

        try {
            const formData = new FormData()
            formData.append("file", file)
            formData.append("mode", "validate")

            if (defaultClassName) {
                formData.append("defaultClassName", defaultClassName)
            }

            const response = await fetch("/api/students/import", {
                method: "POST",
                body: formData,
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error ?? t("failedValidation"))
            }

            setResult(data)
            setMode("preview")
        } catch (caught) {
            console.error(caught)
            setError(
                caught instanceof Error
                    ? caught.message
                    : t("failedValidation"),
            )
        } finally {
            setLoading(false)
        }
    }

    function handleStreamEvent(event: StreamEvent) {
        if (event.type === "start") {
            setProgress((current) => ({
                ...current,
                totalRows: Number(event.totalRows ?? current.totalRows),
                processed: 0,
                importedStudents: 0,
                failedStudents: 0,
                progress: 0,
                successRate: 0,
            }))
            return
        }

        if (event.type === "row-success") {
            setSuccessfulRows((current) => [
                ...current,
                {
                    row: Number(event.row),
                    name: String(event.name ?? ""),
                    admissionNumber: String(event.admissionNumber ?? ""),
                    className: String(event.className ?? ""),
                },
            ])
            return
        }

        if (event.type === "row-failed") {
            const errors = Array.isArray(event.errors)
                ? event.errors.map(String)
                : [String(event.error ?? t("unknownError"))]

            setFailedRows((current) => [
                ...current,
                {
                    row: Number(event.row),
                    stage: String(event.stage ?? "database"),
                    errors,
                    suggestion:
                        typeof event.suggestion === "string"
                            ? event.suggestion
                            : undefined,
                },
            ])
            return
        }

        if (event.type === "progress") {
            setProgress({
                totalRows: Number(event.totalRows ?? 0),
                processed: Number(event.processed ?? 0),
                importedStudents: Number(event.importedStudents ?? 0),
                failedStudents: Number(event.failedStudents ?? 0),
                progress: Number(event.progress ?? 0),
                successRate: Number(event.successRate ?? 0),
            })
            return
        }

        if (event.type === "complete") {
            const finalResult: CompletionResult = {
                totalRows: Number(event.totalRows ?? 0),
                importedStudents: Number(event.importedStudents ?? 0),
                failedStudents: Number(event.failedStudents ?? 0),
                createdParents: Number(event.createdParents ?? 0),
                reusedParents: Number(event.reusedParents ?? 0),
                successRate: Number(event.successRate ?? 0),
                failureRate: Number(event.failureRate ?? 0),
                academicYear:
                    event.academicYear &&
                    typeof event.academicYear === "object"
                        ? event.academicYear as CompletionResult["academicYear"]
                        : undefined,
            }

            setCompletion(finalResult)
            setProgress({
                totalRows: finalResult.totalRows,
                processed: finalResult.totalRows,
                importedStudents: finalResult.importedStudents,
                failedStudents: finalResult.failedStudents,
                progress: 100,
                successRate: finalResult.successRate,
            })
            setMode("complete")
            return
        }

        if (event.type === "fatal") {
            setError(String(event.error ?? t("interruptedMessage")))
            setMode("interrupted")
        }
    }

    async function importFile() {
        if (!file || !result || result.validRows === 0) return

        setLoading(true)
        setError("")
        setSuccessfulRows([])
        setFailedRows([])
        setCompletion(null)

        setProgress({
            totalRows: result.totalRows,
            processed: 0,
            importedStudents: 0,
            failedStudents: 0,
            progress: 0,
            successRate: 0,
        })

        setMode("importing")

        let receivedCompletion = false

        try {
            const formData = new FormData()
            formData.append("file", file)
            formData.append("mode", "import")

            if (defaultClassName) {
                formData.append("defaultClassName", defaultClassName)
            }

            const response = await fetch("/api/students/import", {
                method: "POST",
                body: formData,
            })

            if (!response.ok) {
                const data = await response.json().catch(() => null)
                throw new Error(
                    data?.error ?? "The server rejected the import request.",
                )
            }

            if (!response.body) {
                throw new Error(t("noStream"))
            }

            const reader = response.body.getReader()
            const decoder = new TextDecoder()
            let buffer = ""

            while (true) {
                const { done, value } = await reader.read()

                if (done) break

                buffer += decoder.decode(value, { stream: true })

                const lines = buffer.split("\n")
                buffer = lines.pop() ?? ""

                for (const line of lines) {
                    if (!line.trim()) continue

                    const event = JSON.parse(line) as StreamEvent
                    handleStreamEvent(event)

                    if (event.type === "complete") {
                        receivedCompletion = true
                    }
                }
            }

            buffer += decoder.decode()

            if (buffer.trim()) {
                const event = JSON.parse(buffer) as StreamEvent
                handleStreamEvent(event)

                if (event.type === "complete") {
                    receivedCompletion = true
                }
            }

            if (!receivedCompletion) {
                setMode("interrupted")
                setError(t("interruptedMessage"))
            }
        } catch (caught) {
            console.error(caught)

            if (!receivedCompletion) {
                setMode("interrupted")
                setError(
                    caught instanceof Error
                        ? caught.message
                        : t("interruptedMessage"),
                )
            }
        } finally {
            setLoading(false)
        }
    }

    function chooseAnotherFile() {
        if (loading) return

        setFile(null)
        setResult(null)
        setError("")
        setSuccessfulRows([])
        setFailedRows([])
        setCompletion(null)
        setMode("select")

        if (fileInputRef.current) {
            fileInputRef.current.value = ""
        }
    }

    function downloadTemplate() {
        const content = `${CSV_COLUMNS.join(",")}\r\n`
        const blob = new Blob(
            ["\uFEFF", content],
            { type: "text/csv;charset=utf-8;" },
        )

        const url = URL.createObjectURL(blob)
        const anchor = document.createElement("a")

        anchor.href = url
        anchor.download = "students-import-template.csv"
        document.body.appendChild(anchor)
        anchor.click()
        anchor.remove()

        URL.revokeObjectURL(url)
    }

    const requiredColumns = [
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
    ]

    const optionalColumns = [
        "admissionNumber",
        "nationalId",
        "photo",
        "email",
        "notes",
    ]

    const canClose = !loading

    return (
        <div
            dir={direction}
            className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        >
            <div className="flex max-h-[95vh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950 sm:max-w-5xl sm:rounded-3xl">
                <header className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800 sm:px-7">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                                    <path d="M12 16V4m0 0L7 9m5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </span>
                            <div className="min-w-0">
                                <h2 className="truncate text-lg font-bold text-slate-900 dark:text-white">
                                    {defaultClassName ? t("gradeTitle") : t("title")}
                                </h2>
                                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                    {defaultClassName
                                        ? `${t("gradeSubtitle")} (${defaultClassName})`
                                        : t("subtitle")}
                                </p>
                            </div>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={!canClose}
                        aria-label={t("close")}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                        ×
                    </button>
                </header>

                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
                    {mode === "select" && (
                        <div className="space-y-5">
                            <div
                                onDragOver={(event) => {
                                    event.preventDefault()
                                    setDragging(true)
                                }}
                                onDragLeave={(event) => {
                                    event.preventDefault()
                                    setDragging(false)
                                }}
                                onDrop={(event) => {
                                    event.preventDefault()
                                    setDragging(false)
                                    handleFileChange(event.dataTransfer.files?.[0])
                                }}
                                className={`rounded-2xl border-2 border-dashed p-7 text-center transition sm:p-10 ${
                                    dragging
                                        ? "border-blue-500 bg-blue-50 dark:bg-blue-950/30"
                                        : "border-slate-300 bg-slate-50 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900"
                                }`}
                            >
                                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                                    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.7">
                                        <path d="M12 16V4m0 0L7 9m5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                </div>

                                <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                                    {t("chooseFile")}
                                </h3>

                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    {t("dragFile")}
                                </p>

                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                                >
                                    {t("chooseFile")}
                                </button>

                                <p className="mt-4 text-xs text-slate-400">
                                    {t("fileLimit")}
                                </p>
                            </div>

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".csv,text/csv"
                                className="hidden"
                                onChange={(event) =>
                                    handleFileChange(event.target.files?.[0])
                                }
                            />

                            {file && (
                                <div className="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900 dark:bg-blue-950/30">
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-xs font-black text-blue-700 dark:bg-slate-900 dark:text-blue-300">
                                        CSV
                                    </span>

                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                                            {file.name}
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            {t("selectedFile")} · {formatFileSize(file.size)}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={chooseAnotherFile}
                                        className="text-sm font-semibold text-blue-700 hover:underline dark:text-blue-300"
                                    >
                                        {t("change")}
                                    </button>
                                </div>
                            )}

                            <section className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
                                <button
                                    type="button"
                                    onClick={() => setShowHelp((value) => !value)}
                                    aria-expanded={showHelp}
                                    className="flex w-full items-center justify-between gap-3 bg-white px-4 py-4 text-start transition hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800"
                                >
                                    <span className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                                            ?
                                        </span>
                                        {t("help")}
                                    </span>
                                    <span className="text-slate-400">{showHelp ? "−" : "+"}</span>
                                </button>

                                {showHelp && (
                                    <div className="space-y-4 border-t border-slate-200 p-4 dark:border-slate-800">
                                        <ol className="list-inside list-decimal space-y-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                                            <li>{t("helpStep1")}</li>
                                            <li>{t("helpStep2")}</li>
                                            <li>{t("helpStep3")}</li>
                                            <li>{t("helpStep4")}</li>
                                            <li>{t("helpStep5")}</li>
                                        </ol>

                                        <div>
                                            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-red-700 dark:text-red-300">
                                                {t("required")}
                                            </p>
                                            <div className="flex flex-wrap gap-2">
                                                {requiredColumns.map((column) => (
                                                    <span key={column} className="rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700 dark:bg-red-950/50 dark:text-red-300">
                                                        {column}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        <div>
                                            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-blue-700 dark:text-blue-300">
                                                {t("optional")}
                                            </p>
                                            <div className="flex flex-wrap gap-2">
                                                {optionalColumns.map((column) => (
                                                    <span key={column} className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                                                        {column}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                                            {t("admissionHelp")}
                                        </p>

                                        <button
                                            type="button"
                                            onClick={downloadTemplate}
                                            className="inline-flex items-center gap-2 rounded-lg border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-50 dark:border-blue-900 dark:text-blue-300 dark:hover:bg-blue-950"
                                        >
                                            <span aria-hidden="true">↓</span>
                                            {t("downloadTemplate")}
                                        </button>
                                    </div>
                                )}
                            </section>

                            {error && <ErrorMessage message={error} />}
                        </div>
                    )}

                    {mode === "preview" && result && (
                        <Preview result={result} t={t} />
                    )}

                    {mode === "importing" && (
                        <ProgressView
                            progress={progress}
                            t={t}
                        />
                    )}

                    {mode === "complete" && completion && (
                        <CompletionView
                            result={completion}
                            successfulRows={successfulRows}
                            failedRows={failedRows}
                            t={t}
                        />
                    )}

                    {mode === "interrupted" && (
                        <div className="mx-auto flex max-w-2xl flex-col items-center py-10 text-center">
                            <div className="flex h-20 w-20 animate-pulse items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-300">
                                <svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="1.8">
                                    <path d="M12 8v5m0 4h.01M10.3 3.9 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </div>

                            <h3 className="mt-5 text-xl font-bold text-red-700 dark:text-red-300">
                                {t("interruptedTitle")}
                            </h3>

                            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                                {error || t("interruptedMessage")}
                            </p>

                            <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-800 dark:bg-red-950/50 dark:text-red-200">
                                {t("noRetry")}
                            </p>

                            {progress.processed > 0 && (
                                <div className="mt-5 grid w-full grid-cols-3 gap-2">
                                    <MiniStat label={t("processed")} value={progress.processed} />
                                    <MiniStat label={t("successful")} value={progress.importedStudents} color="green" />
                                    <MiniStat label={t("failed")} value={progress.failedStudents} color="red" />
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <footer className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-5 py-4 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:justify-end sm:px-7">
                    {mode === "select" && (
                        <>
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={loading}
                                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                            >
                                {t("cancel")}
                            </button>

                            <button
                                type="button"
                                onClick={validateFile}
                                disabled={loading || !file}
                                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {loading ? t("validating") : t("validate")}
                            </button>
                        </>
                    )}

                    {mode === "preview" && result && (
                        <>
                            <button
                                type="button"
                                onClick={chooseAnotherFile}
                                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                            >
                                {t("change")}
                            </button>

                            <button
                                type="button"
                                onClick={importFile}
                                disabled={loading || result.validRows === 0}
                                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {loading
                                    ? t("importing")
                                    : `${t("import")} (${result.validRows})`}
                            </button>
                        </>
                    )}

                    {mode === "importing" && (
                        <span className="text-xs font-medium text-slate-500">
                            {t("progressTitle")} · {progress.progress}%
                        </span>
                    )}

                    {(mode === "complete" || mode === "interrupted") && (
                        <button
                            type="button"
                            onClick={() => {
                                if (mode === "complete" && completion?.importedStudents) {
                                    onImported()
                                } else {
                                    onClose()
                                }
                            }}
                            className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                        >
                            {mode === "complete" ? t("done") : t("close")}
                        </button>
                    )}
                </footer>
            </div>
        </div>
    )
}

function Preview({
    result,
    t,
}: {
    result: ValidationResult
    t: (key: string) => string
}) {
    return (
        <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Stat label={t("totalRows")} value={result.totalRows} />
                <Stat label={t("valid")} value={result.validRows} color="green" />
                <Stat label={t("invalid")} value={result.invalidRows} color="red" />
            </div>

            <div className={`rounded-xl border p-4 ${
                result.validRows > 0
                    ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30"
                    : "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/30"
            }`}>
                <p className={`text-sm font-bold ${
                    result.validRows > 0
                        ? "text-emerald-800 dark:text-emerald-300"
                        : "text-red-800 dark:text-red-300"
                }`}>
                    {t("validationTitle")}
                </p>
                <p className="mt-1 text-sm leading-6 text-slate-700 dark:text-slate-300">
                    {result.validRows > 0
                        ? result.invalidRows > 0
                            ? t("validationPartial")
                            : t("validationReady")
                        : t("validationEmpty")}
                </p>
            </div>

            {result.errors && result.errors.length > 0 && (
                <section>
                    <h3 className="mb-3 text-sm font-bold text-red-700 dark:text-red-300">
                        {t("invalid")} ({result.errors.length})
                    </h3>

                    <div className="max-h-72 overflow-y-auto rounded-xl border border-red-200 dark:border-red-900">
                        {result.errors.map((item, index) => (
                            <div
                                key={`${item.row ?? "csv"}-${index}`}
                                className="border-b border-red-100 p-3 last:border-0 dark:border-red-950"
                            >
                                <div className="flex items-start gap-3">
                                    <span className="shrink-0 rounded-lg bg-red-100 px-2 py-1 text-xs font-bold text-red-700 dark:bg-red-950 dark:text-red-300">
                                        {item.row ? `${t("row")} ${item.row}` : "CSV"}
                                    </span>
                                    <div className="min-w-0">
                                        <p className="break-words text-sm text-slate-800 dark:text-slate-200">
                                            {item.message}
                                        </p>
                                        {item.suggestion && (
                                            <p className="mt-2 text-xs leading-5 text-emerald-700 dark:text-emerald-300">
                                                {t("solution")}: {item.suggestion}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {result.validStudents && result.validStudents.length > 0 && (
                <section>
                    <div className="mb-3 flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                            {t("validStudents")}
                        </h3>
                        <span className="text-xs text-slate-500">
                            {t("showing")} {result.validStudents.length}
                        </span>
                    </div>

                    <div className="max-h-72 overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
                        <table className="w-full min-w-[620px] text-start text-sm">
                            <thead className="sticky top-0 bg-slate-100 dark:bg-slate-900">
                                <tr>
                                    <th className="px-3 py-3 text-start text-xs font-bold text-slate-500">{t("row")}</th>
                                    <th className="px-3 py-3 text-start text-xs font-bold text-slate-500">{t("student")}</th>
                                    <th className="px-3 py-3 text-start text-xs font-bold text-slate-500">{t("class")}</th>
                                    <th className="px-3 py-3 text-start text-xs font-bold text-slate-500">{t("parent")}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {result.validStudents.map((student) => (
                                    <tr key={student.row} className="border-t border-slate-100 dark:border-slate-800">
                                        <td className="px-3 py-3 text-xs text-slate-500">{student.row}</td>
                                        <td className="px-3 py-3">
                                            <p className="font-semibold text-slate-900 dark:text-white">{student.name}</p>
                                            <p className="mt-1 text-xs text-slate-500">{student.admissionNumber}</p>
                                        </td>
                                        <td className="px-3 py-3 text-slate-700 dark:text-slate-300">{student.className}</td>
                                        <td className="px-3 py-3 text-slate-700 dark:text-slate-300">{student.parentName}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}
        </div>
    )
}

function ProgressView({
    progress,
    t,
}: {
    progress: ProgressState
    t: (key: string) => string
}) {
    return (
        <div className="mx-auto max-w-2xl space-y-7 py-8">
            <div className="text-center">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-950/50">
                    <span className="h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600 dark:border-blue-900 dark:border-t-blue-400" />
                </div>

                <h3 className="mt-5 text-xl font-bold text-slate-900 dark:text-white">
                    {t("progressTitle")}
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                    {progress.processed} / {progress.totalRows}
                </p>
            </div>

            <div>
                <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {t("processed")}
                    </span>
                    <span className="font-bold tabular-nums text-blue-700 dark:text-blue-300">
                        {progress.progress}%
                    </span>
                </div>

                <div
                    className="h-4 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress.progress}
                    aria-label={t("processed")}
                >
                    <div
                        className="h-full rounded-full bg-blue-600 transition-all duration-500 ease-out"
                        style={{ width: `${progress.progress}%` }}
                    />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <MiniStat label={t("processed")} value={progress.processed} />
                <MiniStat label={t("successful")} value={progress.importedStudents} color="green" />
                <MiniStat label={t("failed")} value={progress.failedStudents} color="red" />
            </div>

            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {t("successRate")}
                    </span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-300">
                        {progress.successRate}%
                    </span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${progress.successRate}%` }}
                    />
                </div>
            </div>

            <p className="text-center text-xs text-slate-500">
                {t("noRetry")}
            </p>
        </div>
    )
}

function CompletionView({
    result,
    successfulRows,
    failedRows,
    t,
}: {
    result: CompletionResult
    successfulRows: SuccessfulRow[]
    failedRows: FailedRow[]
    t: (key: string) => string
}) {
    const hasFailures = result.failedStudents > 0
    const allFailed = result.importedStudents === 0

    return (
        <div className="space-y-6">
            <div className="flex flex-col items-center py-5 text-center">
                <div className={`flex h-20 w-20 animate-[success-pop_500ms_ease-out] items-center justify-center rounded-full ${
                    hasFailures
                        ? "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                        : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                }`}>
                    {allFailed ? (
                        <svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M12 8v5m0 4h.01M10.3 3.9 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    ) : (
                        <svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <path d="m5 12 4 4L19 6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    )}
                </div>

                <h3 className={`mt-4 text-xl font-bold ${
                    hasFailures
                        ? "text-amber-800 dark:text-amber-300"
                        : "text-emerald-800 dark:text-emerald-300"
                }`}>
                    {allFailed
                        ? t("allFailed")
                        : hasFailures
                            ? t("partialCompleted")
                            : t("completed")}
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                    {t("completionTitle")}
                    {result.academicYear?.name
                        ? ` · ${result.academicYear.name}`
                        : ""}
                </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat label={t("totalRows")} value={result.totalRows} />
                <Stat label={t("saved")} value={result.importedStudents} color="green" />
                <Stat label={t("failedRecords")} value={result.failedStudents} color="red" />
                <Stat label={t("successRate")} value={result.successRate} suffix="%" color="blue" />
            </div>

            <div className="grid grid-cols-2 gap-3">
                <MiniStat label={t("parentCreated")} value={result.createdParents} color="green" />
                <MiniStat label={t("parentReused")} value={result.reusedParents} color="blue" />
            </div>

            {successfulRows.length > 0 && (
                <section>
                    <h4 className="mb-3 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                        {t("successDetails")} ({successfulRows.length})
                    </h4>

                    <div className="max-h-64 overflow-auto rounded-xl border border-emerald-200 dark:border-emerald-900">
                        {successfulRows.map((student) => (
                            <div key={student.row} className="flex items-start gap-3 border-b border-emerald-100 p-3 last:border-0 dark:border-emerald-950">
                                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                    ✓
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{student.name}</p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        {t("row")} {student.row} · {student.admissionNumber} · {student.className}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {failedRows.length > 0 && (
                <section>
                    <h4 className="mb-3 text-sm font-bold text-red-700 dark:text-red-300">
                        {t("failureDetails")} ({failedRows.length})
                    </h4>

                    <div className="max-h-80 overflow-auto rounded-xl border border-red-200 dark:border-red-900">
                        {failedRows.map((item, index) => (
                            <div key={`${item.row}-${index}`} className="border-b border-red-100 p-3 last:border-0 dark:border-red-950">
                                <div className="flex items-start gap-3">
                                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-700 dark:bg-red-950 dark:text-red-300">
                                        !
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs font-bold text-red-700 dark:text-red-300">
                                            {t("row")} {item.row} · {item.stage === "validation" ? t("stageValidation") : t("stageDatabase")}
                                        </p>

                                        {item.errors.map((message, errorIndex) => (
                                            <p key={errorIndex} className="mt-1 break-words text-sm text-slate-700 dark:text-slate-300">
                                                {message}
                                            </p>
                                        ))}

                                        {item.suggestion && (
                                            <p className="mt-2 text-xs leading-5 text-emerald-700 dark:text-emerald-300">
                                                {t("solution")}: {item.suggestion}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </div>
    )
}

function Stat({
    label,
    value,
    color = "default",
    suffix = "",
}: {
    label: string
    value: number
    color?: "default" | "green" | "red" | "blue"
    suffix?: string
}) {
    const colors = {
        default: "text-slate-900 dark:text-white",
        green: "text-emerald-700 dark:text-emerald-300",
        red: "text-red-700 dark:text-red-300",
        blue: "text-blue-700 dark:text-blue-300",
    }

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
            <p className={`mt-1 text-2xl font-bold tabular-nums ${colors[color]}`}>
                {value}{suffix}
            </p>
        </div>
    )
}

function MiniStat({
    label,
    value,
    color = "default",
}: {
    label: string
    value: number
    color?: "default" | "green" | "red" | "blue"
}) {
    const colors = {
        default: "text-slate-900 dark:text-white",
        green: "text-emerald-700 dark:text-emerald-300",
        red: "text-red-700 dark:text-red-300",
        blue: "text-blue-700 dark:text-blue-300",
    }

    return (
        <div className="rounded-xl border border-slate-200 bg-white p-3 text-center dark:border-slate-800 dark:bg-slate-900">
            <p className={`text-xl font-bold tabular-nums ${colors[color]}`}>{value}</p>
            <p className="mt-1 text-xs text-slate-500">{label}</p>
        </div>
    )
}

function ErrorMessage({ message }: { message: string }) {
    return (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
            {message}
        </div>
    )
}

function formatFileSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
