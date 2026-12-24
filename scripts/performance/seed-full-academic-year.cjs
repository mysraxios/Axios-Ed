#!/usr/bin/env node

/*
 * CHANGELOG — reliability fixes
 * - Read session dates from `sessionDate` (the actual sessions API/database field),
 *   with `date` retained only as a backward-compatible fallback.
 * - Use `scheduledTeacherId` as the fallback teacher field when building a
 *   session/timetable comparison key.
 * - Improve session-generation failure diagnostics by reporting the POST
 *   `created` / `existing` counts separately from GET-visible session counts.
 * - Preserve the no-blind-retry rule for ambiguous session-generation outcomes.
 * - Preserve existing paths, endpoint names, target school/year configuration,
 *   manifest/checkpoint files, portal-account disablement, and insert-only legacy
 *   attendance behavior.
 */

const fs = require("node:fs")

const path = require("node:path")

const crypto = require("node:crypto")

// Load the same local environment files Next.js uses; shell variables still take precedence.
try { require("@next/env").loadEnvConfig(path.resolve(__dirname, "..", "..")) } catch (error) {
          if (error.code !== "MODULE_NOT_FOUND") throw error
}



const BASE_URL = (process.env.PERF_BASE_URL || "http://localhost:3001").replace(/\/+$/, "")

const EMAIL = process.env.PERF_EMAIL

const PASSWORD = process.env.PERF_PASSWORD

const CONFIRM = process.env.PERF_FULL_YEAR_CONFIRM
const PREFLIGHT_ONLY = process.env.PERF_PREFLIGHT_ONLY === "YES"

const CREATE_PORTAL_ACCOUNTS = false // Deliberately disabled: portal accounts are excluded from this simulation.

const LOCAL_EMAIL_SINK_CONFIRMED = process.env.PERF_LOCAL_EMAIL_SINK === "YES"


const REQUEST_CONCURRENCY = Number(process.env.PERF_REQUEST_CONCURRENCY || 4)

const TARGET_SCHOOL_ID = 3

const TARGET_SLUG = "performance-lab-test"

const ROOT = path.resolve(__dirname, "..", "..")

const STATE_DIR = path.join(ROOT, "tests", "performance")

const MANIFEST_PATH = path.join(STATE_DIR, ".full-academic-year-manifest.local.json")

const CREDENTIALS_PATH = path.join(STATE_DIR, ".full-academic-year-credentials.local.json")
const RUN_LOCK_PATH = path.join(STATE_DIR, ".full-academic-year-run.lock")

const WEEKDAYS = new Set((process.env.PERF_SCHOOL_WEEKDAYS || "0,1,2,3,4")

          .split(",")

          .map((value) => Number(value.trim()))

          .filter((value) => Number.isInteger(value) && value >= 0 && value <= 6))

const PERIODS = [

          ["08:00", "08:45"],

          ["08:45", "09:30"],

          ["10:00", "10:45"],

          ["10:45", "11:30"],

          ["11:30", "12:15"],

]

const GIVEN_NAMES = ["محمد", "أحمد", "آمنة", "مريم", "عمر", "فاطمة", "عبدالله", "سارة", "مصطفى", "زينب", "إبراهيم", "رحمة", "خالد", "هدى", "يوسف", "سمية", "عثمان", "نهى", "طارق", "إسراء"]

const MIDDLE_NAMES = ["النور", "الصادق", "المهدي", "الطيب", "الأمين", "عبدالرحمن", "حسن", "حسين", "علي", "إسماعيل", "مبارك", "بشير", "عوض", "كمال", "سليمان", "إدريس", "طه", "فضل"]

const FAMILY_NAMES = ["الطيب", "عبدالله", "إبراهيم", "حسن", "علي", "إسماعيل", "محمد", "أحمد", "عثمان", "النور", "موسى", "بشير", "صالح", "سليمان", "عوض", "كامل", "ياسين", "الهادي", "المهدي", "المرضي"]

const credentials = readJson(CREDENTIALS_PATH, [])

const manifest = readJson(MANIFEST_PATH, {

          createdAt: new Date().toISOString(),

          target: { schoolId: TARGET_SCHOOL_ID, slug: TARGET_SLUG },

          academicYearId: null,

          counts: {},

          completed: {},

          people: {},

})

let mutationCount = 0

let cookieJar = new Map()



function readJson(file, fallback) {

          if (!fs.existsSync(file)) return fallback

          try {

                    return JSON.parse(fs.readFileSync(file, "utf8"))

          } catch (error) {

                    throw new Error(`Could not read local resume file ${file}: ${error.message}`)

          }

}



function saveJson(file, value) {

          fs.mkdirSync(path.dirname(file), { recursive: true })

          const temporary = `${file}.tmp`

          fs.writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`, { encoding: "utf8", mode: 0o600 })

          fs.renameSync(temporary, file)

}



function checkpoint(force = false) {

          if (!force && mutationCount % 50 !== 0) return

          manifest.updatedAt = new Date().toISOString()

          saveJson(MANIFEST_PATH, manifest)

          saveJson(CREDENTIALS_PATH, credentials)

}



function markMutation() {

          mutationCount++

          checkpoint()

}




function acquireRunLock() {
          fs.mkdirSync(STATE_DIR, { recursive: true })
          const lockPayload = JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString(), target: TARGET_SLUG })
          for (let attempt = 0; attempt < 2; attempt++) {
                    try {
                              const descriptor = fs.openSync(RUN_LOCK_PATH, "wx", 0o600)
                              fs.writeFileSync(descriptor, `${lockPayload}\n`, "utf8")
                              fs.closeSync(descriptor)
                              process.once("exit", () => {
                                        try {
                                                  const lock = readJson(RUN_LOCK_PATH, null)
                                                  if (lock?.pid === process.pid) fs.unlinkSync(RUN_LOCK_PATH)
                                        } catch {}
                              })
                              return
                    } catch (error) {
                              if (error.code !== "EEXIST") throw error
                              const existing = readJson(RUN_LOCK_PATH, null)
                              if (existing?.pid && Number.isInteger(existing.pid)) {
                                        try {
                                                  process.kill(existing.pid, 0)
                                                  throw new Error(`Another academic-year seeding process is already running (PID ${existing.pid}).`)
                                        } catch (probeError) {
                                                  if (probeError.code === "EPERM") throw new Error(`A seeding process lock exists for PID ${existing.pid}; unable to verify whether it is stale.`)
                                                  if (probeError.code !== "ESRCH") throw probeError
                                        }
                              }
                              if (attempt === 0) {
                                        try { fs.unlinkSync(RUN_LOCK_PATH) } catch (unlinkError) {
                                                  if (unlinkError.code !== "ENOENT") throw unlinkError
                                        }
                                        continue
                              }
                    }
          }
          throw new Error("Could not acquire the academic-year seeding lock.")
}

function hashNumber(value) {

          return crypto.createHash("sha256").update(String(value)).digest().readUInt32BE(0)

}



function stableName(key) {

          if (manifest.people?.[key]?.name) return manifest.people[key].name

          const used = new Set([

                    ...Object.values(manifest.people || {}).map((item) => item.name),

                    ...credentials.map((item) => item.name),

          ].filter(Boolean))

          for (let attempt = 0; ; attempt++) {

                    const seed = hashNumber(`${key}:${attempt}`)

                    const name = `${GIVEN_NAMES[seed % GIVEN_NAMES.length]} ${MIDDLE_NAMES[Math.floor(seed / 17) % MIDDLE_NAMES.length]} ${FAMILY_NAMES[Math.floor(seed / 263) % FAMILY_NAMES.length]}`

                    if (!used.has(name)) return name

          }

}



function stableNumber(key, maximum) {

          return hashNumber(key) % maximum

}



async function mapLimit(items, limit, handler) {

          const results = new Array(items.length)

          let cursor = 0

          await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {

                    while (cursor < items.length) {

                              const index = cursor++

                              results[index] = await handler(items[index], index)

                    }

          }))

          return results

}



function cookieHeader(jar) {

          return [...jar.entries()].map(([key, value]) => `${key}=${value}`).join("; ")

}



async function request(pathname, { method = "GET", body } = {}) {

          const headers = { accept: "application/json", origin: BASE_URL }

          if (body !== undefined) headers["content-type"] = "application/json"

          const cookie = cookieHeader(cookieJar)

          if (cookie) headers.cookie = cookie

          const response = await fetch(`${BASE_URL}${pathname}`, {

                    method,

                    headers,

                    body: body === undefined ? undefined : JSON.stringify(body),

                    redirect: "manual",

                    signal: AbortSignal.timeout(Number(process.env.PERF_REQUEST_TIMEOUT_MS || 60000)),

          })

          const setCookies = typeof response.headers.getSetCookie === "function"

                    ? response.headers.getSetCookie()

                    : [response.headers.get("set-cookie")].filter(Boolean)

          for (const raw of setCookies) {

                    const pair = raw.split(";", 1)[0]

                    const split = pair.indexOf("=")

                    if (split < 1) continue

                    const name = pair.slice(0, split).trim()

                    const value = pair.slice(split + 1).trim()

                    if (value) cookieJar.set(name, value)

                    else cookieJar.delete(name)

          }

          const text = await response.text()

          let data = null

          try {

                    data = text ? JSON.parse(text) : null

          } catch {

                    data = { raw: text.slice(0, 500) }

          }

          return { response, data }

}



class ApiHttpError extends Error {
          constructor(method, pathname, status, statusText, data, headers) {
                    const detail = data?.error || data?.message || data?.raw || statusText || "HTTP error"
                    super(`${method} ${pathname} failed (${status}): ${detail}`)
                    this.name = "ApiHttpError"
                    this.method = method
                    this.pathname = pathname
                    this.status = status
                    this.statusText = statusText
                    this.data = data
                    this.headers = headers
          }
}

function describeRequestError(error) {
          const cause = error?.cause
          return {
                    name: error?.name || "Error",
                    message: error?.message || String(error),
                    code: error?.code || cause?.code || null,
                    causeName: cause?.name || null,
                    causeMessage: cause?.message || null,
                    causeCode: cause?.code || null,
          }
}

async function api(pathname, options = {}) {
          const method = options.method || "GET"
          // Only idempotent reads are automatically retried. Mutations are reconciled
          // by their caller because a lost response may follow a committed write.
          const maxRetries = method === "GET" ? 4 : 0
          for (let attempt = 0; attempt <= maxRetries; attempt++) {
                    let result
                    try {
                              result = await request(pathname, options)
                    } catch (error) {
                              if (method !== "GET" || attempt === maxRetries) throw error
                              await new Promise((resolve) => setTimeout(resolve, Math.min(500 * (2 ** attempt), 8000)))
                              continue
                    }
                    const status = result.response.status
                    if ((status === 408 || status === 429 || status >= 500) && attempt < maxRetries) {
                              const retryAfter = Number(result.response.headers.get("retry-after"))
                              const delay = Number.isFinite(retryAfter) && retryAfter > 0
                                        ? Math.min(retryAfter * 1000, 30000)
                                        : Math.min(500 * (2 ** attempt), 8000)
                              await new Promise((resolve) => setTimeout(resolve, delay))
                              continue
                    }
                    if (!result.response.ok) {
                              throw new ApiHttpError(method, pathname, status, result.response.statusText, result.data, result.response.headers)
                    }
                    return result.data
          }
          throw new Error(`Retry limit reached for GET ${pathname}.`)
}


let attendanceSqlite = null
let attendanceInsertTransaction = null

function openPerformanceLabAttendanceDatabase() {
          if (attendanceSqlite) return attendanceSqlite

          let Database
          try {
                    Database = require("better-sqlite3")
          } catch (error) {
                    throw new Error(`Cannot load better-sqlite3 from this workspace. Install dependencies in the project before running the Seeder. ${error.message}`)
          }

          const databaseDirectory = process.env.SCHOOL_DATABASE_DIR?.trim()
                    ? path.resolve(process.env.SCHOOL_DATABASE_DIR.trim())
                    : path.join(ROOT, "databases")
          const configuredDatabasePath = path.resolve(databaseDirectory, `school_${TARGET_SCHOOL_ID}.db`)
          if (!fs.existsSync(configuredDatabasePath) || !fs.statSync(configuredDatabasePath).isFile()) {
                    throw new Error(`Safety stop: existing Performance Lab database was not found at ${configuredDatabasePath}. The Seeder will never create a database file.`)
          }
          const databasePath = fs.realpathSync(configuredDatabasePath)
          const normalizedPath = databasePath.toLowerCase().replace(/\\/g, "/")
          if (normalizedPath.startsWith("c:/programdata/taseety/")) {
                    throw new Error("Safety stop: refusing to write to the installed TASEETY database under C:\\ProgramData\\TASEETY.")
          }
          if (path.basename(databasePath).toLowerCase() !== "school_3.db") {
                    throw new Error(`Safety stop: unexpected attendance database path: ${databasePath}`)
          }
          const db = new Database(databasePath, { fileMustExist: true, timeout: 15000 })
          try {
                    db.pragma("foreign_keys = ON")
                    db.pragma("busy_timeout = 15000")
                    const table = db.prepare("PRAGMA table_info(attendance)").all()
                    const requiredColumns = ["id", "student_enrollment_id", "subject_id", "date", "status", "note"]
                    const actualColumns = new Set(table.map((column) => column.name))
                    const missingColumns = requiredColumns.filter((column) => !actualColumns.has(column))
                    if (missingColumns.length) throw new Error(`attendance table is missing required columns: ${missingColumns.join(", ")}`)

                    const uniqueKeys = db.prepare("PRAGMA index_list(attendance)").all()
                              .filter((index) => Number(index.unique) === 1)
                              .map((index) => db.prepare(`PRAGMA index_info(${JSON.stringify(index.name)})`).all().map((column) => column.name))
                    const hasExpectedUniqueKey = uniqueKeys.some((columns) =>
                              columns.length === 3
                              && columns[0] === "student_enrollment_id"
                              && columns[1] === "subject_id"
                              && columns[2] === "date")
                    if (!hasExpectedUniqueKey) throw new Error("attendance table does not have the expected unique key (student_enrollment_id, subject_id, date); refusing direct writes.")

                    const foreignKeysEnabled = Number(db.pragma("foreign_keys", { simple: true })) === 1
                    if (!foreignKeysEnabled) throw new Error("SQLite foreign-key enforcement could not be enabled.")

                    const insert = db.prepare(`
                              INSERT INTO attendance (
                                        id, student_enrollment_id, subject_id, date, status, note
                              ) VALUES (
                                        @id, @studentEnrollmentId, @subjectId, @date, @status, @note
                              )
                              ON CONFLICT(student_enrollment_id, subject_id, date) DO NOTHING
                    `)
                    const readBack = db.prepare(`
                              SELECT status FROM attendance
                              WHERE student_enrollment_id = @studentEnrollmentId
                                AND subject_id = @subjectId
                                AND date = @date
                    `)
                    attendanceInsertTransaction = db.transaction((records) => {
                              let inserted = 0
                              let existing = 0
                              const conflicts = []
                              for (const record of records) {
                                        const result = insert.run({
                                                  id: crypto.randomUUID(),
                                                  studentEnrollmentId: record.studentEnrollmentId,
                                                  subjectId: record.subjectId,
                                                  date: record.date,
                                                  status: record.status,
                                                  note: record.note ?? null,
                                        })
                                        if (result.changes === 1) inserted++
                                        else existing++
                                        const persisted = readBack.get({
                                                  studentEnrollmentId: record.studentEnrollmentId,
                                                  subjectId: record.subjectId,
                                                  date: record.date,
                                        })
                                        if (!persisted) {
                                                  conflicts.push(`${record.studentEnrollmentId}:${record.subjectId}:${record.date}:missing`)
                                        } else if (persisted.status !== record.status) {
                                                  conflicts.push(`${record.studentEnrollmentId}:${record.subjectId}:${record.date}:status=${persisted.status},expected=${record.status}`)
                                        }
                              }
                              return { inserted, existing, conflicts }
                    })

                    attendanceSqlite = db
                    process.once("exit", () => {
                              try { if (attendanceSqlite?.open) attendanceSqlite.close() } catch {}
                    })
                    log("attendance-db", `Connected to existing Performance Lab database: ${databasePath}. Legacy attendance will use insert-only SQLite transactions; existing rows will not be updated.`)
                    return db
          } catch (error) {
                    try { db.close() } catch {}
                    throw new Error(`Attendance SQLite safety check failed: ${error.message}`)
          }
}

function insertLegacyAttendanceBatch(records) {
          if (!attendanceSqlite || !attendanceInsertTransaction) openPerformanceLabAttendanceDatabase()
          return attendanceInsertTransaction.immediate(records)
}

async function login() {

          cookieJar = new Map()

          await api("/api/auth/sign-in/email", {

                    method: "POST",

                    body: { email: EMAIL, password: PASSWORD },

          })

          if (cookieJar.size === 0) throw new Error("Principal sign-in did not return a session cookie.")

}



function rows(payload, keys, endpoint) {

          if (Array.isArray(payload)) return payload

          for (const key of keys) {

                    if (Array.isArray(payload?.[key])) return payload[key]

          }

          if (Array.isArray(payload?.data)) return payload.data

          throw new Error(`Unexpected ${endpoint} response; cannot safely reconcile existing records.`)

}



function addCredential(entry) {

          const index = credentials.findIndex((item) => item.email.toLowerCase() === entry.email.toLowerCase())

          if (index >= 0) credentials[index] = { ...credentials[index], ...entry }

          else credentials.push(entry)

          checkpoint(true)

}



function recordCredentialGap(email, userId) {

          manifest.credentialRecoveryRequired ??= []

          if (!manifest.credentialRecoveryRequired.some((item) => item.email === email)) {

                    manifest.credentialRecoveryRequired.push({ email, userId, action: "Use the application's account recovery workflow; the seeder will not reset existing credentials." })

                    checkpoint(true)

          }

}



function dateAt(year, fraction) {

          const start = Date.parse(`${year.startDate}T12:00:00Z`)

          const end = Date.parse(`${year.endDate}T12:00:00Z`)

          return new Date(start + Math.floor((end - start) * fraction)).toISOString().slice(0, 10)

}

function localDateString(date = new Date()) {
          const year = date.getFullYear()
          const month = String(date.getMonth() + 1).padStart(2, "0")
          const day = String(date.getDate()).padStart(2, "0")
          return `${year}-${month}-${day}`
}

function localTimeString(date = new Date()) {
          return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`
}



function calendarDates(start, end) {
          const output = []
          const cursor = new Date(`${start}T12:00:00Z`)
          const last = new Date(`${end}T12:00:00Z`)
          for (; cursor <= last; cursor.setUTCDate(cursor.getUTCDate() + 1)) output.push(cursor.toISOString().slice(0, 10))
          return output
}

function schoolDates(start, end) {
          return calendarDates(start, end).filter((date) => WEEKDAYS.has(new Date(`${date}T12:00:00Z`).getUTCDay()))
}



function attendanceStatus(key) {

          const value = stableNumber(key, 100)

          if (value < 3) return "absent"

          if (value < 6) return "excused"

          if (value < 10) return "late"

          return "present"

}



function log(category, message) {

          console.log(`[${category}] ${message}`)

}



async function ensureStaffAccount({ role, key, phone, qualification, specialization }) {

          const accountList = rows(await api("/api/settings/users"), ["users"], "/api/settings/users")

          const email = `sim.${key}@performance.test`

          const current = accountList.find((item) => item.email?.toLowerCase() === email)

          let userId

          let created = false

          if (current) {

                    if (current.schoolRole !== role) throw new Error(`Existing ${email} has role ${current.schoolRole}, expected ${role}.`)

                    if (current.banned) throw new Error(`Existing ${email} is banned; refusing to assign it a school role.`)

                    if (current.provisioningStatus !== "active") throw new Error(`Existing ${email} is not fully provisioned; use the application's normal recovery workflow.`)

                    userId = current.id

                    if (!credentials.some((item) => item.email.toLowerCase() === email)) recordCredentialGap(email, userId)

          } else {

                    if (!LOCAL_EMAIL_SINK_CONFIRMED) {

                              throw new Error("Staff provisioning invokes email verification. Set PERF_LOCAL_EMAIL_SINK=YES only when the local app is configured with a non-delivering test mail sink.")

                    }

                    const name = stableName(`staff:${key}`)

                    const result = await api("/api/staff", {

                              method: "POST",

                              body: { name, email, phone, role },

                    })

                    const staff = result?.staff

                    if (!staff?.id || Number(staff.schoolId) !== TARGET_SCHOOL_ID || staff.role !== role) {

                              throw new Error(`Staff account response did not verify school/role for ${email}.`)

                    }

                    userId = staff.id

                    created = true

                    if (!result.initialPassword) {

                              throw new Error(`The new account ${email} has no returned initial password; stop and recover it through the application's account workflow.`)

                    }

                    addCredential({ email, password: result.initialPassword, role, userId, name })

                    manifest.people[key] = { id: userId, role, name }

                    checkpoint(true)

          }

          if (created) {

                    const profile = await api(`/api/staff/${encodeURIComponent(userId)}`)

                    if (!profile?.profile) throw new Error(`New staff profile was not created for ${email}.`)

                    await api(`/api/staff/${encodeURIComponent(userId)}`, {

                              method: "PATCH",

                              body: {

                                        phone,

                                        dateOfBirth: "1985-06-15",

                                        gender: stableNumber(key, 2) === 0 ? "female" : "male",

                                        nationality: "Sudanese",

                                        nationalId: `SIM-${key.toUpperCase()}`,

                                        address: "شارع النيل، الخرطوم",

                                        city: "الخرطوم",

                                        qualification,

                                        employmentDate: "2020-09-01",

                                        specialization,

                                        emergencyContactName: stableName(`emergency:${key}`),

                                        emergencyContactPhone: `+249900${String(hashNumber(key) % 1000000).padStart(6, "0")}`,

                              },

                    })

          }

          if (created) markMutation()

          log("staff", `${created ? "Created" : "Reused"} ${role} account ${email}`)

          return userId

}



async function ensureLeadership(classes, departments, year) {

          const roles = [

                    { role: "deputy", key: "deputy-1", phone: "+249900000101", qualification: "Master of Education", specialization: "School administration" },

                    ...classes.map((schoolClass, index) => ({

                              role: "head_of_class",

                              key: `class-head-${index + 1}`,

                              classId: schoolClass.id,

                              phone: `+249900000${String(200 + index).slice(-3)}`,

                              qualification: "Bachelor of Education",

                              specialization: "Class leadership",

                    })),

                    ...departments.map((department, index) => ({

                              role: "head_of_department",

                              key: `department-head-${index + 1}`,

                              departmentId: department.id,

                              phone: `+249900000${String(300 + index).slice(-3)}`,

                              qualification: "Bachelor of Education",

                              specialization: department.name,

                    })),

          ]

          const userIds = new Map()

          for (const item of roles) {

                    userIds.set(item.key, await ensureStaffAccount(item))

          }

          const classHeads = rows(await api("/api/class-heads"), ["assignments", "classHeads"], "/api/class-heads")

          for (const item of roles.filter((entry) => entry.classId)) {

                    const existing = classHeads.find((row) => row.classId === item.classId && row.academicYearId === year.id)

                    if (existing && existing.userId !== userIds.get(item.key)) {
                              throw new Error(`Class ${item.classId} already has a different head (${existing.userId}); preserving the existing assignment instead of replacing it.`)
                    }

                    if (!existing) {

                              await api("/api/class-heads", {

                                        method: "POST",

                                        body: { userId: userIds.get(item.key), classId: item.classId },

                              })

                              markMutation()

                    }

          }

          const deptHeads = rows(await api("/api/department-heads"), ["assignments", "departmentHeads"], "/api/department-heads")

          for (const item of roles.filter((entry) => entry.departmentId)) {

                    const existing = deptHeads.find((row) => row.departmentId === item.departmentId && row.academicYearId === year.id && row.userId === userIds.get(item.key))

                    if (!existing) {

                              await api("/api/department-heads", {

                                        method: "POST",

                                        body: { userId: userIds.get(item.key), departmentId: item.departmentId },

                              })

                              markMutation()

                    }

          }

          log("leadership", "Deputy, class-head, and department-head assignments reconciled.")

}



async function ensurePortalAccounts() {
          log("portals", "Portal account creation intentionally disabled; existing portal records and manifest entries are untouched.")
}



async function ensureAssignments(classes, subjects, year) {
          const rawCurrent = rows(
                    await api(`/api/teacher-assignments?academicYearId=${encodeURIComponent(year.id)}`),
                    ["assignments", "teacherAssignments"],
                    "/api/teacher-assignments",
          )
          // The GET route filters by the requested academic year but deliberately does not
          // include academicYearId in each returned assignment. Restore that known scope here.
          const current = rawCurrent.map((item) => ({ ...item, academicYearId: year.id }))
          const staff = rows(await api("/api/staff"), ["staff"], "/api/staff")
          const teachableRoles = new Set(["principal", "deputy", "teacher", "head_of_class", "head_of_department"])
          const teachers = staff.filter((item) =>
                    teachableRoles.has(item.role) && !item.banned && item.provisioningStatus === "active",
          )
          if (teachers.length === 0) throw new Error("No active, non-banned teaching accounts are available.")

          const teacherById = new Map(teachers.map((item) => [item.id, item]))
          const classIds = new Set(classes.map((item) => item.id))
          const subjectIdsInSchool = new Set(subjects.map((item) => item.id))
          for (const assignment of current) {
                    if (!classIds.has(assignment.classId) || !subjectIdsInSchool.has(assignment.subjectId)) {
                              throw new Error(`Existing assignment references an unknown class or subject (${assignment.classId}:${assignment.subjectId}); preserving it and stopping.`)
                    }
                    if (!teacherById.has(assignment.teacherId)) {
                              throw new Error(`Existing assignment ${assignment.classId}:${assignment.subjectId} references a missing, inactive, banned, or non-teachable account (${assignment.teacherId}).`)
                    }
          }

          const teacherLoad = new Map(teachers.map((item) => [item.id, current.filter((assignment) => assignment.teacherId === item.id).length]))
          const keys = new Set(current.map((item) => `${item.classId}:${item.subjectId}`))
          for (const schoolClass of classes) {
                    const curriculum = await api(`/api/core-subjects?academicYearId=${encodeURIComponent(year.id)}&classId=${encodeURIComponent(schoolClass.id)}`)
                    const curriculumSubjectIds = Array.isArray(curriculum.subjectIds) ? curriculum.subjectIds : []
                    if (curriculumSubjectIds.length === 0) throw new Error(`Class ${schoolClass.name} has no configured curriculum; refusing to invent subject assignments.`)
                    for (const subjectId of curriculumSubjectIds) {
                              if (!subjectIdsInSchool.has(subjectId)) throw new Error(`Curriculum for ${schoolClass.name} references unknown subject ${subjectId}.`)
                              const key = `${schoolClass.id}:${subjectId}`
                              if (keys.has(key)) continue
                              const minimumLoad = Math.min(...teachers.map((teacher) => teacherLoad.get(teacher.id) || 0))
                              const leastLoaded = teachers.filter((teacher) => (teacherLoad.get(teacher.id) || 0) === minimumLoad)
                              const teacher = leastLoaded[stableNumber(key, leastLoaded.length)]
                              const response = await api("/api/teacher-assignments", {
                                        method: "POST",
                                        body: { teacherId: teacher.id, classId: schoolClass.id, subjectId },
                              })
                              const created = response?.assignment
                              if (!created || created.teacherId !== teacher.id || created.classId !== schoolClass.id || created.subjectId !== subjectId || created.academicYearId !== year.id) {
                                        throw new Error(`Teacher assignment API did not return the expected persisted assignment for ${key}.`)
                              }
                              current.push(created)
                              teacherLoad.set(teacher.id, (teacherLoad.get(teacher.id) || 0) + 1)
                              keys.add(key)
                              markMutation()
                    }
          }
          log("assignments", `Verified ${current.length} assignment rows covering ${keys.size} class/subject pairs.`)
          return current
}



function slotTimeConflicts(existing, candidate) {

          return existing.some((slot) => slot.isActive &&

                    slot.academicYearId === candidate.academicYearId &&

                    slot.dayOfWeek === candidate.dayOfWeek &&

                    slot.startTime < candidate.endTime &&

                    candidate.startTime < slot.endTime &&

                    (slot.classId === candidate.classId || slot.teacherId === candidate.teacherId))

}



async function ensureTimetable(classes, assignments, year) {
          const config = await api("/api/settings/timetable")
          if (config.migrationPending) throw new Error("Timetable migrations are pending; refusing to change the feature flag or create slots.")
          if (!config.timetableEnabled) {
                    await api("/api/settings/timetable", { method: "PATCH", body: { timetableEnabled: true } })
                    markMutation()
                    log("timetable", "Enabled the existing school's timetable feature through its settings API.")
          }

          const currentResponse = await api(`/api/timetable?academicYearId=${encodeURIComponent(year.id)}`)
          const current = rows(currentResponse, ["slots"], "/api/timetable").map((row) => row.slot || row)
          const active = current.filter((slot) => slot.isActive)
          const assignmentKeys = new Set(assignments.map((item) => `${item.classId}:${item.subjectId}:${item.teacherId}`))
          for (const slot of active) {
                    if (slot.academicYearId !== year.id || !assignmentKeys.has(`${slot.classId}:${slot.subjectId}:${slot.teacherId}`)) {
                              throw new Error(`Existing active timetable slot ${slot.id} does not match a current-year teacher assignment; preserving it and stopping.`)
                    }
          }
          for (let index = 0; index < active.length; index++) {
                    const conflict = active.slice(index + 1).find((slot) => slotTimeConflicts([slot], active[index]))
                    if (conflict) throw new Error(`Existing active timetable slots conflict: ${active[index].id || index} and ${conflict.id || "another slot"}. Resolve the existing schedule manually before simulation.`)
          }

          const isComplete = () => [...WEEKDAYS].every((day) => PERIODS.every((_, periodIndex) =>
                    classes.every((schoolClass) => active.some((slot) => slot.classId === schoolClass.id && slot.dayOfWeek === day && slot.periodNumber === periodIndex + 1)),
          ))
          if (!isComplete()) {
                    // The timetable GET endpoint hides inactive slots. POST can reactivate an
                    // inactive slot in-place. If any historical sessions exist, do not risk
                    // changing a slot that those sessions reference.
                    for (const date of calendarDates(year.startDate, year.endDate)) {
                              const existingSessions = rows(
                                        await api(`/api/timetable/sessions?date=${encodeURIComponent(date)}`),
                                        ["sessions"],
                                        "/api/timetable/sessions",
                              )
                              if (existingSessions.some((session) => session.academicYearId === year.id && session.timetableSlotId)) {
                                        throw new Error("The timetable is incomplete but historical sessions already exist. The API hides inactive slots and may reactivate/rewrite them; refusing to alter timetable history.")
                              }
                    }
          }

          for (const day of [...WEEKDAYS].sort((a, b) => a - b)) {
                    for (let period = 1; period <= PERIODS.length; period++) {
                              for (const schoolClass of classes) {
                                        if (active.some((slot) => slot.classId === schoolClass.id && slot.dayOfWeek === day && slot.periodNumber === period)) continue
                                        const offerings = assignments.filter((item) => item.classId === schoolClass.id && item.academicYearId === year.id)
                                        if (!offerings.length) throw new Error(`No assigned subjects for ${schoolClass.name}.`)
                                        const [startTime, endTime] = PERIODS[period - 1]
                                        let selected = null
                                        for (let offset = 0; offset < offerings.length; offset++) {
                                                  const candidateOffering = offerings[(day * PERIODS.length + period + offset) % offerings.length]
                                                  const candidate = {
                                                            academicYearId: year.id,
                                                            classId: schoolClass.id,
                                                            subjectId: candidateOffering.subjectId,
                                                            teacherId: candidateOffering.teacherId,
                                                            dayOfWeek: day,
                                                            periodNumber: period,
                                                            startTime,
                                                            endTime,
                                                  }
                                                  if (!slotTimeConflicts(active, candidate)) { selected = candidate; break }
                                        }
                                        if (!selected) throw new Error(`Could not assign a conflict-free teacher for ${schoolClass.name}, weekday ${day}, period ${period}.`)
                                        const response = await api("/api/timetable", { method: "POST", body: { ...selected, name: "Performance Lab weekly timetable" } })
                                        const createdSlot = response?.slot
                                        if (!createdSlot?.id || createdSlot.classId !== selected.classId || createdSlot.subjectId !== selected.subjectId || createdSlot.teacherId !== selected.teacherId || createdSlot.academicYearId !== year.id) {
                                                  throw new Error(`Timetable API did not return the expected slot for ${schoolClass.name}, weekday ${day}, period ${period}.`)
                                        }
                                        active.push(createdSlot)
                                        markMutation()
                              }
                    }
          }
          if (!isComplete()) throw new Error("Timetable API returned successfully but the weekly timetable is still incomplete.")
          log("timetable", `Weekly schedule verified: ${active.length} active slots.`)
          return active
}



function isTransientRequestFailure(error) {
          if (error instanceof ApiHttpError) return error.status === 429
          const detail = describeRequestError(error)
          return error instanceof TypeError
                    || /fetch failed|network error|socket|ECONNRESET|ECONNREFUSED|ETIMEDOUT|UND_ERR|ABORT_ERR/i.test(
                              `${detail.message} ${detail.code || ""} ${detail.causeMessage || ""} ${detail.causeCode || ""}`,
                    )
}

async function expectedSessionsForDate(date, year) {
          const weekday = new Date(`${date}T12:00:00Z`).getUTCDay()
          const timetable = await api(`/api/timetable?academicYearId=${encodeURIComponent(year.id)}`)
          const slots = rows(timetable, ["slots"], "/api/timetable").map((row) => row.slot || row)
          return slots.filter((slot) =>
                    slot.isActive && slot.academicYearId === year.id && Number(slot.dayOfWeek) === weekday,
          )
}

function sessionDateOf(session) {
          // The sessions API returns the database field as `sessionDate`.
          // Keep `date` as a compatibility fallback for older response shapes.
          return String(session?.sessionDate ?? session?.date ?? "").slice(0, 10)
}

function sessionSlotKey(session) {
          if (session.timetableSlotId !== undefined && session.timetableSlotId !== null) return `slot:${session.timetableSlotId}`
          return [
                    session.classId,
                    session.subjectId,
                    session.scheduledTeacherId ?? session.teacherId,
                    session.periodNumber,
                    session.startTime,
                    session.endTime,
          ].join("|")
}

function verifyExpectedSessionSet(date, year, sessions, expectedSlots) {
          if (!expectedSlots.length) throw new Error(`No active timetable slots are configured for ${date} in academic year ${year.id}.`)
          const expectedKeys = new Set(expectedSlots.map((slot) =>
                    slot.id !== undefined && slot.id !== null
                              ? `slot:${slot.id}`
                              : [slot.classId, slot.subjectId, slot.teacherId, slot.periodNumber, slot.startTime, slot.endTime].join("|"),
          ))
          const actualKeys = sessions.map(sessionSlotKey)
          const duplicates = actualKeys.filter((key, index) => actualKeys.indexOf(key) !== index)
          if (duplicates.length) throw new Error(`Session generation for ${date} returned duplicate timetable sessions: ${[...new Set(duplicates)].join(", ")}.`)
          const actualSet = new Set(actualKeys)
          const missing = [...expectedKeys].filter((key) => !actualSet.has(key))
          const unexpected = [...actualSet].filter((key) => !expectedKeys.has(key))
          if (missing.length || unexpected.length || sessions.length !== expectedSlots.length) {
                    throw new Error(`Session set mismatch for ${date}: expected ${expectedSlots.length}, received ${sessions.length}; missing=${missing.length}, unexpected=${unexpected.length}.`)
          }
          for (const session of sessions) {
                    if (session.academicYearId !== year.id || sessionDateOf(session) !== date) {
                              throw new Error(`Session ${session.id || "(unknown)"} does not belong to ${date} and academic year ${year.id}.`)
                    }
          }
          return sessions
}

async function readSessionsForDate(date, year) {
          const payload = await api(`/api/timetable/sessions?date=${encodeURIComponent(date)}`)
          return rows(payload, ["sessions"], "/api/timetable/sessions")
                    .filter((item) => item.academicYearId === year.id && sessionDateOf(item) === date)
}

async function ensureSessionsForDate(date, year) {
          const expectedSlots = await expectedSessionsForDate(date, year)
          if (!expectedSlots.length) throw new Error(`No active timetable slots exist for ${date}; check weekday configuration and the existing timetable.`)

          const isComplete = (sessions) => sessions.length === expectedSlots.length
                    && (() => {
                              try { verifyExpectedSessionSet(date, year, sessions, expectedSlots); return true }
                              catch { return false }
                    })()
          let sessions = await readSessionsForDate(date, year)
          if (isComplete(sessions)) return verifyExpectedSessionSet(date, year, sessions, expectedSlots)
          if (sessions.length) {
                    // A previous run may have stopped after a partial commit. Allow an
                    // in-flight server operation to finish, but never issue another POST.
                    for (const delay of [1000, 3000, 7000]) {
                              await new Promise((resolve) => setTimeout(resolve, delay))
                              sessions = await readSessionsForDate(date, year)
                              if (isComplete(sessions)) return verifyExpectedSessionSet(date, year, sessions, expectedSlots)
                    }
                    throw new Error(`Partial session set already exists for ${date} (${sessions.length}/${expectedSlots.length}). It was preserved; no POST retry was sent because the previous request may still be processing.`)
          }

          let postError = null
          let postResponse = null
          try {
                    postResponse = await api("/api/timetable/sessions", { method: "POST", body: { date, academicYearId: year.id } })
          } catch (error) {
                    postError = error
          }

          if (!postError) {
                    const returnedSessions = Array.isArray(postResponse?.sessions)
                              ? postResponse.sessions
                              : Array.isArray(postResponse?.data?.sessions)
                                        ? postResponse.data.sessions
                                        : null
                    if (returnedSessions) {
                              verifyExpectedSessionSet(
                                        date,
                                        year,
                                        returnedSessions.filter((item) => item.academicYearId === year.id && sessionDateOf(item) === date),
                                        expectedSlots,
                              )
                    }
                    let partialCount = 0
                    for (const delay of [0, 1000, 3000, 7000]) {
                              if (delay) await new Promise((resolve) => setTimeout(resolve, delay))
                              sessions = await readSessionsForDate(date, year)
                              if (isComplete(sessions)) return verifyExpectedSessionSet(date, year, sessions, expectedSlots)
                              partialCount = Math.max(partialCount, sessions.length)
                    }
                    throw new Error(
                              `Session generation POST returned success for ${date}, but read-back never confirmed the complete set `
                              + `(${partialCount}/${expectedSlots.length} visible). `
                              + `POST reported created=${Number.isInteger(postResponse?.created) ? postResponse.created : "unknown"}, `
                              + `existing=${Number.isInteger(postResponse?.existing) ? postResponse.existing : "unknown"}. `
                              + `The GET endpoint may be filtering sessions by timetable access, or the database may not contain the expected rows. `
                              + `No retry was sent.`,
                    )
          }

          if (postError instanceof ApiHttpError) {
                    const status = postError.status
                    if ([400, 401, 403, 404, 422].includes(status)) throw postError
                    if (status !== 429 && status < 500 && status !== 408) throw postError
          }

          const details = describeRequestError(postError)
          log("sessions", `POST outcome for ${date} is uncertain: ${JSON.stringify(details)}`)

          let reachable = false
          let reachabilityError = null
          try {
                    await api("/api/school")
                    reachable = true
          } catch (error) {
                    reachabilityError = error
          }

          let partialCount = 0
          for (const delay of [1000, 3000, 7000]) {
                    await new Promise((resolve) => setTimeout(resolve, delay))
                    sessions = await readSessionsForDate(date, year)
                    if (isComplete(sessions)) return verifyExpectedSessionSet(date, year, sessions, expectedSlots)
                    partialCount = Math.max(partialCount, sessions.length)
          }

          if (!reachable) {
                    throw new Error(`Session generation for ${date} remains uncertain; server reachability failed. POST=${JSON.stringify(details)}; health=${reachabilityError?.message || "unknown"}. No retry was sent.`)
          }
          if (partialCount) {
                    throw new Error(`Session generation for ${date} is partially committed (${partialCount}/${expectedSlots.length}). Existing sessions were preserved; no retry was sent because it could duplicate sessions still being generated.`)
          }

          // Only an explicit 429 is treated as a rejected request eligible for one
          // bounded retry. Network failures, timeouts and 5xx responses remain
          // ambiguous; without server transaction/unique-key guarantees, retrying
          // could race an earlier in-flight request and create duplicates.
          if (!(postError instanceof ApiHttpError) || postError.status !== 429) {
                    throw new Error(`Session generation for ${date} is still uncertain after server recovery and repeated read-back. POST=${JSON.stringify(details)}. No retry: client-side absence cannot prove the original request did not commit.`)
          }

          const retryAfter = Number(postError.headers?.get?.("retry-after"))
          await new Promise((resolve) => setTimeout(resolve, Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter * 1000, 15000) : 3000))
          sessions = await readSessionsForDate(date, year)
          if (isComplete(sessions)) return verifyExpectedSessionSet(date, year, sessions, expectedSlots)
          if (sessions.length) throw new Error(`Session generation retry for ${date} is blocked by a partial set (${sessions.length}/${expectedSlots.length}); no duplicate-producing retry was sent.`)

          const retryResponse = await api("/api/timetable/sessions", { method: "POST", body: { date, academicYearId: year.id } })
          sessions = await readSessionsForDate(date, year)
          if (!isComplete(sessions)) {
                    throw new Error(`Session generation retry for ${date} returned ${retryResponse === null ? "empty success" : "success"}, but the complete expected set was not confirmed (${sessions.length}/${expectedSlots.length}).`)
          }
          return verifyExpectedSessionSet(date, year, sessions, expectedSlots)
}

// PUT can also commit before a connection drops. On an uncertain response,
// read the roster, count already-persisted requested marks, and retry only
// records still empty. Never replace a mark that now contains another status.
async function saveSessionAttendanceSafely(sessionId, records) {
          const endpoint = `/api/timetable/sessions/${encodeURIComponent(sessionId)}/student-attendance`
          const reconcile = async () => {
                    const current = rows(await api(endpoint), ["roster"], "session student attendance roster")
                    const byEnrollment = new Map(current.map((item) => [item.enrollmentId, item]))
                    const missing = []
                    for (const record of records) {
                              const currentRecord = byEnrollment.get(record.enrollmentId)
                              if (!currentRecord) throw new Error(`Attendance read-back failed: enrollment ${record.enrollmentId} is missing from session ${sessionId}.`)
                              if (currentRecord.attendance === record.status) continue
                              if (currentRecord.attendance) throw new Error(`Attendance conflict for enrollment ${record.enrollmentId} in session ${sessionId}: existing ${currentRecord.attendance} was preserved; requested ${record.status}.`)
                              missing.push(record)
                    }
                    return missing
          }

          const initiallyMissing = await reconcile()
          if (!initiallyMissing.length) return records.length

          let response = null
          let writeError = null
          try {
                    response = await api(endpoint, { method: "PUT", body: { records: initiallyMissing } })
          } catch (error) {
                    writeError = error
          }

          let missing
          try {
                    missing = await reconcile()
          } catch (readError) {
                    throw new Error(`Attendance write for session ${sessionId} could not be reconciled. Write=${writeError?.message || "HTTP success"}; read-back=${readError.message}`)
          }
          if (!missing.length) return records.length

          if (writeError instanceof ApiHttpError) {
                    const status = writeError.status
                    if ([400, 401, 403, 422].includes(status)) throw writeError
                    if (status === 409) throw new Error(`Attendance API returned 409 for session ${sessionId}; ${missing.length} marks remain missing after reconciliation. No retry.`)
                    if (status === 429) {
                              const retryAfter = Number(writeError.headers?.get?.("retry-after"))
                              await new Promise((resolve) => setTimeout(resolve, Number.isFinite(retryAfter) && retryAfter > 0 ? Math.min(retryAfter * 1000, 15000) : 1000))
                              missing = await reconcile()
                              if (!missing.length) return records.length
                              const retryResponse = await api(endpoint, { method: "PUT", body: { records: missing } })
                              missing = await reconcile()
                              if (missing.length) throw new Error(`Attendance retry for session ${sessionId} returned ${retryResponse === null ? "empty success" : "success"}, but ${missing.length} marks remain missing.`)
                              return records.length
                    }
                    if (status >= 500 || status === 408) throw new Error(`Attendance write for session ${sessionId} returned HTTP ${status}; ${missing.length} marks remain missing. Reconciled existing marks; no retry because commit status is uncertain.`)
                    throw writeError
          }

          if (writeError) {
                    throw new Error(`Attendance write for session ${sessionId} had a network/transport failure; ${missing.length} marks remain missing after read-back. Cause=${JSON.stringify(describeRequestError(writeError))}. No retry because the original request may still be processing.`)
          }

          throw new Error(`Attendance API returned success for session ${sessionId}, but ${missing.length} marks remain missing after read-back. Response=${response === null ? "empty" : typeof response}. No retry was sent.`)
}

async function simulateAttendance(year, classes, enrollments) {
          const byClass = new Map(classes.map((item) => [item.id, []]))
          for (const enrollment of enrollments) {
                    const list = byClass.get(enrollment.classId)
                    if (!list) throw new Error(`Enrollment ${enrollment.id} references an unknown class.`)
                    list.push(enrollment)
          }

          const today = localDateString()
          const attendanceEndDate = today < year.endDate ? today : year.endDate
          const dates = today < year.startDate ? [] : schoolDates(year.startDate, attendanceEndDate)
          // Resume only after the last fully reconciled school day. A crash mid-day
          // safely replays that day; session rosters are reconciled through the API,
          // while legacy attendance uses insert-only SQLite transactions.
          const attendanceScheduleFingerprint = crypto.createHash("sha256")
                    .update(`${year.id}|${year.startDate}|${year.endDate}|${[...WEEKDAYS].sort((a, b) => a - b).join(",")}`)
                    .digest("hex")
          const scheduleUnchanged = manifest.completed.attendanceScheduleFingerprint === attendanceScheduleFingerprint
          const previousThrough = scheduleUnchanged && manifest.academicYearId === year.id ? manifest.counts.attendanceThrough : null
          if (!scheduleUnchanged) {
                    log("attendance", "School-week configuration changed; safely reconciling attendance dates again without overwriting existing marks.")
                    manifest.counts.attendanceSchoolDays = 0
                    manifest.counts.attendanceSessions = 0
                    manifest.counts.sessionAttendanceRecordsObserved = 0
                    manifest.counts.sessionAttendanceRecordsCreated = 0
                    manifest.counts.legacyAttendanceRecordsObserved = 0
                    manifest.counts.legacyAttendanceRecordsCreated = 0
                    manifest.counts.legacyAttendanceRecordsExisting = 0
                    manifest.counts.attendanceThrough = null
                    manifest.completed.attendanceScheduleFingerprint = attendanceScheduleFingerprint
                    checkpoint(true)
          }
          const resumeIndex = previousThrough ? dates.findIndex((date) => date > previousThrough) : 0
          const firstPendingIndex = resumeIndex < 0 ? dates.length : resumeIndex
          let processedSessions = Number(manifest.counts.attendanceSessions || 0)
          let sessionRowsObserved = Number(manifest.counts.sessionAttendanceRecordsObserved || 0)
          let sessionRowsCreated = Number(manifest.counts.sessionAttendanceRecordsCreated || 0)
          let legacyRowsObserved = Number(manifest.counts.legacyAttendanceRecordsObserved || 0)
          let legacyRowsCreated = Number(manifest.counts.legacyAttendanceRecordsCreated || 0)
          let legacyRowsExisting = Number(manifest.counts.legacyAttendanceRecordsExisting || 0)

          if (firstPendingIndex >= dates.length && manifest.counts.attendanceThrough === dates.at(-1)) {
                    log("attendance", `Already reconciled through ${manifest.counts.attendanceThrough}; skipping ${dates.length} completed school days.`)
                    manifest.completed.sessionAttendanceThroughToday = true
                    manifest.completed.legacyAttendanceThroughToday = true
                    manifest.completed.attendanceThroughToday = true
                    manifest.completed.attendanceComplete = today >= year.endDate
                    checkpoint(true)
                    return
          }

          if (firstPendingIndex > 0) log("attendance", `Resuming after ${dates[firstPendingIndex - 1]}; ${firstPendingIndex} school days are already checkpointed.`)

          for (let dateIndex = firstPendingIndex; dateIndex < dates.length; dateIndex++) {
                    const date = dates[dateIndex]
                    const sessions = await ensureSessionsForDate(date, year)

                    for (const schoolClass of classes) {
                              const classSessions = sessions
                                        .filter((item) => item.classId === schoolClass.id && item.academicYearId === year.id)
                                        .sort((a, b) => String(a.startTime).localeCompare(String(b.startTime)))
                              if (classSessions.length === 0) throw new Error(`No timetable sessions exist for ${schoolClass.name} on ${date}.`)
                              const expected = byClass.get(schoolClass.id)
                              const legacySubjectSessions = new Map()

                              for (const session of classSessions) {
                                        if (session.status === "cancelled") continue
                                        const rosterResult = await api(`/api/timetable/sessions/${encodeURIComponent(session.id)}/student-attendance`)
                                        const roster = rows(rosterResult, ["roster"], "session student attendance roster")
                                        if (roster.length !== expected.length) {
                                                  throw new Error(`Attendance roster mismatch for ${schoolClass.name} on ${date}, session ${session.id}: expected ${expected.length}, received ${roster.length}.`)
                                        }
                                        sessionRowsObserved += roster.length
                                        const statusByEnrollment = new Map()
                                        const missingSessionRecords = []
                                        for (const item of roster) {
                                                  const status = item.attendance || attendanceStatus(`${item.enrollmentId}:${date}:${session.subjectId}`)
                                                  statusByEnrollment.set(item.enrollmentId, status)
                                                  if (!item.attendance) missingSessionRecords.push({ enrollmentId: item.enrollmentId, status, note: null })
                                        }
                                        if (missingSessionRecords.length) {
                                                  const confirmedSaved = await saveSessionAttendanceSafely(session.id, missingSessionRecords)
                                                  sessionRowsCreated += confirmedSaved
                                                  markMutation()
                                        }
                                        processedSessions++
                                        if (!legacySubjectSessions.has(session.subjectId)) {
                                                  legacySubjectSessions.set(session.subjectId, statusByEnrollment)
                                        }
                              }

                              // The primary Attendance page and Analytics use the legacy `attendance`
                              // table, not session_student_attendance. Write this table directly in
                              // one SQLite transaction per class/subject/day. ON CONFLICT DO NOTHING
                              // makes a replay safe without generating thousands of HTTP 409s.
                              for (const [subjectId, sessionStatuses] of legacySubjectSessions) {
                                        const legacyRecords = expected.map((enrollment) => ({
                                                  studentEnrollmentId: enrollment.id,
                                                  subjectId,
                                                  date,
                                                  status: sessionStatuses.get(enrollment.id) || attendanceStatus(`${enrollment.id}:${date}:${subjectId}`),
                                                  note: "Academic-year simulation attendance",
                                        }))
                                        legacyRowsObserved += legacyRecords.length
                                        const result = insertLegacyAttendanceBatch(legacyRecords)
                                        if (result.conflicts?.length) {
                                                  throw new Error(`Legacy attendance reconciliation found ${result.conflicts.length} pre-existing/mismatched rows for ${date}, subject ${subjectId}. Existing rows were preserved. Examples: ${result.conflicts.slice(0, 5).join("; ")}`)
                                        }
                                        legacyRowsCreated += result.inserted
                                        legacyRowsExisting += result.existing
                              }
                    }

                    {
                              manifest.counts.attendanceSchoolDays = dateIndex + 1
                              manifest.counts.attendanceSessions = processedSessions
                              manifest.counts.sessionAttendanceRecordsObserved = sessionRowsObserved
                              manifest.counts.sessionAttendanceRecordsCreated = sessionRowsCreated
                              manifest.counts.legacyAttendanceRecordsObserved = legacyRowsObserved
                              manifest.counts.legacyAttendanceRecordsCreated = legacyRowsCreated
                              manifest.counts.legacyAttendanceRecordsExisting = legacyRowsExisting
                              manifest.counts.attendanceThrough = date
                              manifest.attendanceDateCheckpoints ??= {}
                              manifest.attendanceDateCheckpoints[date] = {
                                        academicYearId: year.id,
                                        sessions: sessions.length,
                                        sessionAttendanceRows: sessions
                                                  .filter((session) => session.status !== "cancelled")
                                                  .reduce((total, session) => total + byClass.get(session.classId).length, 0),
                                        legacyRowsObserved: legacyRowsObserved,
                                        verifiedAt: new Date().toISOString(),
                              }
                              checkpoint(true)
                              log("attendance", `${dateIndex + 1}/${dates.length} school days through ${date}; ${processedSessions} sessions, ${sessionRowsCreated} new session marks, ${legacyRowsCreated} legacy rows inserted, ${legacyRowsExisting} already existed.`)
                    }
          }

          manifest.counts.attendanceSchoolDays = dates.length
          manifest.counts.attendanceSessions = processedSessions
          manifest.counts.sessionAttendanceRecordsObserved = sessionRowsObserved
          manifest.counts.sessionAttendanceRecordsCreated = sessionRowsCreated
          manifest.counts.legacyAttendanceRecordsObserved = legacyRowsObserved
          manifest.counts.legacyAttendanceRecordsCreated = legacyRowsCreated
          manifest.counts.legacyAttendanceRecordsExisting = legacyRowsExisting
          manifest.counts.attendanceThrough = dates.at(-1) || null
          manifest.completed.sessionAttendanceThroughToday = true
          manifest.completed.legacyAttendanceThroughToday = true
          manifest.completed.attendanceThroughToday = true
          manifest.completed.attendanceComplete = today >= year.endDate
          manifest.coverageLimitations ??= {}
          manifest.coverageLimitations.teacherAttendance = "Historical teacher check-in/out is not generated: the application stamps server time and exposes no supported historical-date input."
          manifest.coverageLimitations.futureStudentAttendance = today < year.endDate ? `Student attendance is generated only through ${today}; future dates are intentionally left untouched until they occur.` : null
          checkpoint(true)
}
async function ensureAssessmentsAndGrades(classes, assignments, enrollments, year) {

          const tests = rows(await api("/api/tests"), ["tests"], "/api/tests")

          const exams = rows(await api("/api/exams"), ["exams"], "/api/exams")

          const offerings = [...new Map(assignments

                    .filter((item) => item.academicYearId === year.id)

                    .map((item) => [`${item.classId}:${item.subjectId}`, item])).values()]

          const enrollmentByClass = new Map(classes.map((schoolClass) => [

                    schoolClass.id,

                    enrollments.filter((item) => item.classId === schoolClass.id && item.academicYearId === year.id),

          ]))

          const planned = []

          for (const offering of offerings) {

                    for (let term = 1; term <= 3; term++) {

                              const name = `Continuous Assessment ${term} - ${offering.classId} - ${offering.subjectId}`

                              let test = tests.find((item) => item.name === name && item.classId === offering.classId && item.subjectId === offering.subjectId && item.academicYearId === year.id)

                              if (!test) {

                                        test = await api("/api/tests", {

                                                  method: "POST",

                                                  body: {

                                                            name,

                                                            subjectId: offering.subjectId,

                                                            classId: offering.classId,

                                                            testDate: dateAt(year, [0.18, 0.5, 0.78][term - 1]),

                                                            maxScore: 20,

                                                            term: `term${term}`,

                                                  },

                                        })

                                        tests.push(test)

                                        markMutation()

                              }

                              planned.push({ kind: "test", item: test })

                    }

                    for (const [type, fraction] of [["QUIZ", 0.12], ["MONTHLY", 0.34], ["MIDTERM", 0.58], ["FINAL", 0.9]]) {

                              let exam = exams.find((item) => item.classId === offering.classId && item.subjectId === offering.subjectId && item.academicYearId === year.id && item.type === type)

                              if (!exam) {

                                        exam = await api("/api/exams", {

                                                  method: "POST",

                                                  body: { subjectId: offering.subjectId, classId: offering.classId, type, examDate: dateAt(year, fraction), maxScore: 100 },

                                        })

                                        exams.push(exam)

                                        markMutation()

                              }

                              planned.push({ kind: "exam", item: exam })

                    }

          }

          const allGrades = []
          const today = localDateString()
          manifest.completedAssessments ??= {}
          let gradedAssessmentCount = 0
          let pendingFutureAssessmentCount = 0

          for (let index = 0; index < planned.length; index++) {

                    const assessment = planned[index]
                    const assessmentDate = String(assessment.item.testDate || assessment.item.examDate || assessment.item.date || "").slice(0, 10)
                    if (!/^\d{4}-\d{2}-\d{2}$/.test(assessmentDate)) {
                              throw new Error(`Assessment ${assessment.item.id} has no valid assessment date; refusing to create grades.`)
                    }
                    if (assessmentDate > today) {
                              pendingFutureAssessmentCount++
                              allGrades.push({ assessmentId: assessment.item.id, gradeCount: 0, pendingUntil: assessmentDate })
                              continue
                    }

                    const assessmentId = assessment.item.id

                    const type = assessment.kind
                    const assessmentKey = `${type}:${assessmentId}`
                    const roster = enrollmentByClass.get(assessment.item.classId) || []
                    const rosterFingerprint = crypto.createHash("sha256")
                              .update(roster.map((item) => String(item.id)).sort().join("\n"))
                              .digest("hex")

                    // Skip only when the completed marker still matches the exact roster.
                    // A newly enrolled student invalidates the marker and triggers reconciliation.
                    if (manifest.completedAssessments[assessmentKey]?.rosterFingerprint === rosterFingerprint
                              && manifest.completedAssessments[assessmentKey]?.gradeCount === roster.length) {
                              allGrades.push({ assessmentId, gradeCount: roster.length, assessmentDate, resumed: true })
                              gradedAssessmentCount++
                              continue
                    }

                    const grades = rows(await api(`/api/grades?assessmentId=${encodeURIComponent(assessmentId)}&type=${type}`), ["grades"], "/api/grades")

                    const existingEnrollmentIds = new Set(grades.map((item) => item.studentEnrollmentId))

                    const missing = roster.filter((enrollment) => !existingEnrollmentIds.has(enrollment.id))

                    await mapLimit(missing, REQUEST_CONCURRENCY, async (enrollment) => {

                              const maxScore = assessment.item.maxScore

                              const score = Math.max(0, Math.min(maxScore, Math.round(maxScore * (0.45 + stableNumber(`${assessmentId}:${enrollment.id}`, 56) / 100))))

                              await api("/api/grades", {

                                        method: "POST",

                                        body: {

                                                  studentEnrollmentId: enrollment.id,

                                                  ...(type === "test" ? { testId: assessmentId } : { examId: assessmentId }),

                                                  score,

                                                  note: "Recorded through the academic-year simulation",

                                        },

                              })

                              existingEnrollmentIds.add(enrollment.id)

                    })

                    mutationCount += missing.length

                    if (missing.length) checkpoint(true)

                    if (existingEnrollmentIds.size !== roster.length) {
                              throw new Error(`Assessment ${assessmentId} is incomplete: ${existingEnrollmentIds.size}/${roster.length} grade rows persisted.`)
                    }
                    manifest.completedAssessments[assessmentKey] = {
                              rosterFingerprint,
                              gradeCount: existingEnrollmentIds.size,
                              completedAt: new Date().toISOString(),
                    }
                    allGrades.push({ assessmentId, gradeCount: existingEnrollmentIds.size, assessmentDate })
                    gradedAssessmentCount++
                    manifest.counts.assessments = planned.length
                    manifest.counts.gradedAssessments = gradedAssessmentCount
                    manifest.counts.futureAssessmentsPending = pendingFutureAssessmentCount
                    checkpoint(true)

                    if ((index + 1) % 10 === 0 || index === planned.length - 1) {

                              manifest.counts.assessments = planned.length

                              manifest.counts.gradedAssessments = gradedAssessmentCount
                              manifest.counts.futureAssessmentsPending = pendingFutureAssessmentCount

                              checkpoint(true)

                              log("assessments", `${index + 1}/${planned.length} assessments have complete class marks.`)

                    }

          }

          manifest.counts.assessments = planned.length
          manifest.counts.gradedAssessments = gradedAssessmentCount
          manifest.counts.futureAssessmentsPending = pendingFutureAssessmentCount
          manifest.completed.assessmentsAndGrades = pendingFutureAssessmentCount === 0
          manifest.coverageLimitations ??= {}
          manifest.coverageLimitations.futureAssessmentGrades = pendingFutureAssessmentCount
              ? `${pendingFutureAssessmentCount} future-dated assessments were created/scheduled but intentionally left ungraded until their assessment dates.`
              : null
          checkpoint(true)
          return { tests, exams, allGrades, pendingFutureAssessmentCount }

}



async function completeResultsAndCertificates(year, enrollments, classes) {
    const results = await api(`/api/results?academicYearId=${encodeURIComponent(year.id)}`)
    if (!Array.isArray(results) || results.length !== enrollments.length) throw new Error(`Results endpoint returned ${Array.isArray(results) ? results.length : "a non-array"} rows; expected ${enrollments.length} for the active year.`)

    const today = localDateString()
    const exams = rows(await api("/api/exams"), ["exams"], "/api/exams")
    const midtermExamDates = exams.filter((item) => item.academicYearId === year.id && item.type === "MIDTERM").map((item) => item.examDate).filter(Boolean).sort()
    const midtermDate = midtermExamDates.at(-1) || dateAt(year, 0.58)
    const yearHasEnded = today >= year.endDate
    const midtermHasPassed = today >= midtermDate
    const activeYear = rows(await api("/api/academic-years"), ["academicYears"], "/api/academic-years")
        .find((item) => item.id === year.id)
    if (!activeYear) throw new Error("Could not verify the configured academic year.")

    let midtermIssued = 0
    if (midtermHasPassed) {
        // The current MID_TERM preview branch returns no eligible rows. History + POST is
        // the supported issuance contract; POST validates year membership and deduplicates.
        const historyResponse = await api(
            `/api/school-certificates?mode=history&academicYearId=${encodeURIComponent(year.id)}&certificateType=MID_TERM`,
        )
        if (!Array.isArray(historyResponse?.history)) throw new Error("MID_TERM certificate history returned an unexpected response.")
        const existingMidtermIds = new Set(historyResponse.history.map((item) => item.enrollmentId))
        const missingMidtermIds = enrollments.filter((item) => !existingMidtermIds.has(item.id)).map((item) => item.id)
        if (missingMidtermIds.length) {
            const issued = await api("/api/school-certificates", {
                method: "POST",
                body: { academicYearId: year.id, certificateType: "MID_TERM", enrollmentIds: missingMidtermIds, notes: "Academic-year midterm record" },
            })
            midtermIssued = historyResponse.history.length + Number(issued?.issuedCount || 0)
            markMutation()
        } else {
            midtermIssued = historyResponse.history.length
        }
    }

    // Promotion decisions and completion certificates change the academic record.
    // Require every due assessment to have a reconciled class roster before finalization.
    if (yearHasEnded && (!manifest.completed.assessmentsAndGrades || Number(manifest.counts.futureAssessmentsPending || 0) > 0)) {
        throw new Error("Year-end promotion is blocked: assessment/grade reconciliation is not complete.")
    }

    // Never finalize promotion or completion certificates while the configured year is still in progress.
    if (!yearHasEnded) {
        manifest.counts.resultsVerified = true
        manifest.counts.midtermCertificates = midtermIssued
        manifest.counts.completionCertificates = 0
        manifest.counts.computedCertificates = 0
        manifest.completed.resultsAndCertificates = false
        manifest.coverageLimitations ??= {}
        manifest.coverageLimitations.progressionPendingUntil = year.endDate
        checkpoint(true)
        log("progression", `Results are readable; promotion and completion certificates are deferred until the academic year ends on ${year.endDate}.`)
        return
    }

    const review = await api("/api/promotion", {
        method: "POST",
        body: { academicYearId: year.id, action: "review" },
    })
    if (review?.status !== "promotion_ready") {
        throw new Error(`Promotion review did not complete: ${review?.status || "unknown status"}.`)
    }
    const finalized = await api("/api/promotion", {
        method: "POST",
        body: { academicYearId: year.id, action: "finalize_decisions" },
    })
    if (!finalized?.success) throw new Error("Promotion decisions could not be finalized.")

    const completionPreview = await api(
        `/api/school-certificates?mode=preview&academicYearId=${encodeURIComponent(year.id)}&certificateType=SCHOOL_COMPLETION`,
    )
    const completionRows = Array.isArray(completionPreview.students) ? completionPreview.students : []
    const completionIds = completionRows.filter((item) => !item.alreadyIssued).map((item) => item.enrollmentId)
    if (completionIds.length) {
        await api("/api/school-certificates", {
            method: "POST",
            body: { academicYearId: year.id, certificateType: "SCHOOL_COMPLETION", enrollmentIds: completionIds },
        })
        markMutation()
    }

    const highestGrade = Math.max(...classes.map((item) => Number(item.gradeLevel)))
    const graduates = enrollments.filter((item) => {
        const schoolClass = classes.find((candidate) => candidate.id === item.classId)
        return schoolClass && Number(schoolClass.gradeLevel) === highestGrade
    })
    for (const enrollment of graduates) {
        await api(`/api/certificates/${encodeURIComponent(enrollment.id)}`)
    }

    manifest.counts.resultsVerified = true
    manifest.counts.promotionDecisionsFinalized = finalized.processed ?? null
    manifest.counts.midtermCertificates = midtermIssued
    manifest.counts.completionCertificates = completionIds.length
    manifest.counts.computedCertificates = graduates.length
    manifest.completed.resultsAndCertificates = true
    delete manifest.coverageLimitations?.progressionPendingUntil
    checkpoint(true)
    log("progression", "Academic year ended: promotion decisions finalized and eligible completion certificates processed.")
}

async function verifyReports(year) {
          const [analytics, reports, notificationRows, enrollments] = await Promise.all([
                    api("/api/analytics"),
                    api(`/api/reports?academicYearId=${encodeURIComponent(year.id)}`),
                    api("/api/notifications"),
                    api("/api/enrollments"),
          ])
          const yearEnrollments = rows(enrollments, ["enrollments"], "/api/enrollments").filter((item) => item.academicYearId === year.id)
          if (!analytics || typeof analytics !== "object" || !Number.isFinite(analytics.attendanceRecords) || !Number.isFinite(analytics.grades)) {
                    throw new Error("Analytics endpoint returned incomplete source-data metrics.")
          }
          if (!reports || typeof reports !== "object" || !Array.isArray(reports.results)) {
                    throw new Error("Reports endpoint returned an unexpected response shape.")
          }
          if (reports.results.length !== yearEnrollments.length) {
                    throw new Error(`Reports returned ${reports.results.length} rows; expected ${yearEnrollments.length} for academic year ${year.name}.`)
          }
          const expectedLegacyAttendance = Number(manifest.counts.legacyAttendanceRecordsObserved || 0)
          if (yearEnrollments.length > 0 && analytics.attendanceRecords < expectedLegacyAttendance) {
                    throw new Error(`Analytics reports ${analytics.attendanceRecords} legacy attendance rows, fewer than the ${expectedLegacyAttendance} rows the seeder observed/attempted.`)
          }
          if (!Array.isArray(notificationRows)) throw new Error("Notifications endpoint returned an unexpected response.")

          manifest.counts.reportEndpointsVerified = 2
          manifest.counts.reportRows = reports.results.length
          manifest.counts.analyticsAttendanceRecords = analytics.attendanceRecords
          manifest.counts.analyticsGrades = analytics.grades
          manifest.counts.notificationsVisibleToPrincipal = notificationRows.length
          manifest.completed.reportsAndAnalytics = true
          manifest.completed.notificationInboxVerified = true
          manifest.completed.notificationsGenerated = false
          manifest.coverageLimitations ??= {}
          manifest.coverageLimitations.notifications = "Portal-account creation is intentionally disabled. Grade notifications only target linked student/parent portal recipients; the principal-scoped inbox read does not prove school-wide notification generation. No cross-school cron was invoked."
          checkpoint(true)
          log("reports", `Verified ${reports.results.length} report rows and analytics source counts. Principal notification inbox is readable; notification generation is not claimed.`)
}



async function main() {

          if (path.resolve(process.cwd()) !== ROOT) {

                    throw new Error(`Run this script from its workspace root: ${ROOT}`)

          }

          const baseUrl = new URL(BASE_URL)

          if (baseUrl.port !== "3001") {
                    throw new Error("Safety stop: this Seeder is restricted to the VS Code development server on port 3001. Port 3000 is the installed TASEETY service and is not a test target.")
          }

          if (!["http:", "https:"].includes(baseUrl.protocol)

                    || !["localhost", "127.0.0.1", "::1", "[::1]"].includes(baseUrl.hostname)

                    || baseUrl.username

                    || baseUrl.password

                    || baseUrl.pathname !== "/"

                    || baseUrl.search

                    || baseUrl.hash) {

                    throw new Error("Safety stop: PERF_BASE_URL must be a local localhost/loopback origin without credentials or a path.")

          }

          if (!EMAIL || !PASSWORD) throw new Error("Set PERF_EMAIL and PERF_PASSWORD for the Performance Lab principal.")

          if (!PREFLIGHT_ONLY && CONFIRM !== "YES") throw new Error("Safety stop: set PERF_FULL_YEAR_CONFIRM=YES to confirm the dedicated simulation run.")

          if (!Number.isInteger(REQUEST_CONCURRENCY) || REQUEST_CONCURRENCY < 1 || REQUEST_CONCURRENCY > 8) {

                    throw new Error("PERF_REQUEST_CONCURRENCY must be a whole number from 1 through 8.")

          }

          if (manifest.target?.schoolId !== TARGET_SCHOOL_ID || manifest.target?.slug !== TARGET_SLUG) {

                    throw new Error("Resume manifest target does not match Performance Lab school 3.")

          }

          if (!PREFLIGHT_ONLY) acquireRunLock()
          await login()

          const identity = await api("/api/school")

          const school = identity?.school

          if (Number(school?.id) !== TARGET_SCHOOL_ID || school?.slug !== TARGET_SLUG) {

                    throw new Error(`Safety stop: authenticated principal is not assigned to Performance Lab school ${TARGET_SCHOOL_ID} (${TARGET_SLUG}).`)

          }

          const staff = rows(await api("/api/staff"), ["staff"], "/api/staff")

          if (!staff.some((item) => item.role === "principal" && item.email?.toLowerCase() === EMAIL.toLowerCase())) {

                    throw new Error("The supplied credentials are not the active principal account for Performance Lab.")

          }

          const years = rows(await api("/api/academic-years"), ["academicYears"], "/api/academic-years")

          const activeYears = years.filter((item) => item.isActive)
          if (activeYears.length !== 1) throw new Error(`Expected exactly one active academic year; found ${activeYears.length}.`)
          const year = activeYears[0]
          if (year.startDate !== "2026-01-01" || year.endDate !== "2027-12-31") {
                    throw new Error(`Safety stop: expected academic year 2026-01-01 through 2027-12-31; received ${year.startDate} through ${year.endDate}.`)
          }

          if (manifest.academicYearId && manifest.academicYearId !== year.id) {

                    throw new Error("The active academic year changed since the manifest checkpoint; refusing to cross years.")

          }

          manifest.academicYearId = year.id
          manifest.resumeFormatVersion = 2

          manifest.academicYear = { id: year.id, name: year.name, startDate: year.startDate, endDate: year.endDate }

          manifest.school = { id: school.id, slug: school.slug, name: school.name }

          manifest.coverageLimitations = {
                    ...(manifest.coverageLimitations || {}),
                    historicalTeacherAttendance: "Teacher attendance is not fabricated by this seeder. The application requires real-time staff check-in/out and has no supported historical-date input.",
                    futureAttendance: "Student attendance is generated only through the current local date; future school days are intentionally left untouched.",
                    futureGrades: "Grades are created only when the associated test/exam date has arrived; future-dated assessments remain ungraded.",
                    holidays: "No academic-holiday/calendar table or API exists; non-school dates are limited to PERF_SCHOOL_WEEKDAYS (default Sunday-Thursday).",
                    rooms: "The timetable schema has no room field.",
                    schoolCompletion: "School-completion certificates are issued only for students the application marks eligible after finalized promotion decisions.",
                    portalAccounts: "Portal account creation is intentionally disabled; existing portal accounts, credentials, and manifest entries are untouched.",
                    portalNotifications: "Notification generation is not simulated because portal account creation is disabled; only the principal notification inbox read is verified.",
                    holidays: "No holiday/calendar API is used by this Seeder. School days are derived only from PERF_SCHOOL_WEEKDAYS; configured holidays cannot be excluded without an existing supported API.",
                    promotionAndCompletionCertificates: "Promotion decisions and SCHOOL_COMPLETION certificates remain deferred until the configured academic year end date; the Seeder does not close or deactivate the academic year.",
                    reportValueReconciliation: "Reports are checked for one row per active-year enrollment and analytics aggregates are checked against observed legacy attendance. Individual report calculations are not independently recomputed by this Seeder.",
          }
          if (!PREFLIGHT_ONLY) checkpoint(true)



          const classes = rows(await api("/api/classes"), ["classes"], "/api/classes").sort((a, b) => a.gradeLevel - b.gradeLevel)

          const subjects = rows(await api("/api/subjects"), ["subjects"], "/api/subjects")

          const departments = rows(await api("/api/departments"), ["departments"], "/api/departments")

          const enrollments = rows(await api("/api/enrollments"), ["enrollments"], "/api/enrollments")

                    .filter((item) => item.academicYearId === year.id)

          if (classes.length !== 6) throw new Error(`Expected the existing six Performance Lab classes; found ${classes.length}.`)

          if (subjects.length === 0 || departments.length === 0 || enrollments.length === 0) {

                    throw new Error("Existing curriculum or enrollment data is incomplete; refusing to invent replacement school records.")

          }

          if (new Set(enrollments.map((item) => item.studentId || item.student?.id)).size !== enrollments.length) {
                    throw new Error("Duplicate student enrollments were detected for the active year.")
          }
          for (const schoolClass of classes) {
                    const classEnrollmentCount = enrollments.filter((item) => item.classId === schoolClass.id).length
                    if (classEnrollmentCount === 0) throw new Error(`Class ${schoolClass.name} has no active-year enrollments.`)
                    if (classEnrollmentCount > 200) throw new Error(`Class ${schoolClass.name} has ${classEnrollmentCount} enrollments; session attendance API accepts at most 200 records per request.`)
          }

          const principal = staff.find((item) => item.role === "principal" && item.email?.toLowerCase() === EMAIL.toLowerCase())



          log("preflight", `Verified school ${TARGET_SCHOOL_ID}; year ${year.name} (${year.startDate} to ${year.endDate}); ${classes.length} classes, ${subjects.length} subjects, ${enrollments.length} enrollments.`)

          if (WEEKDAYS.size === 0) throw new Error("PERF_SCHOOL_WEEKDAYS must contain at least one weekday index (0=Sunday through 6=Saturday).")

          if (PREFLIGHT_ONLY) {
                    const assignmentRows = rows(await api(`/api/teacher-assignments?academicYearId=${encodeURIComponent(year.id)}`), ["assignments", "teacherAssignments"], "/api/teacher-assignments")
                    const activeTeacherIds = new Set(staff.filter((item) => !item.banned && item.provisioningStatus === "active" && ["principal", "deputy", "teacher", "head_of_class", "head_of_department"].includes(item.role)).map((item) => item.id))
                    const classIds = new Set(classes.map((item) => item.id))
                    const subjectIds = new Set(subjects.map((item) => item.id))
                    const assignmentKeys = new Set()
                    for (const assignment of assignmentRows) {
                              if (!activeTeacherIds.has(assignment.teacherId)) throw new Error(`Preflight: assignment ${assignment.classId}:${assignment.subjectId} references an inactive or non-teachable account.`)
                              if (!classIds.has(assignment.classId) || !subjectIds.has(assignment.subjectId)) throw new Error(`Preflight: assignment ${assignment.classId}:${assignment.subjectId} references an unknown class or subject.`)
                              assignmentKeys.add(`${assignment.classId}:${assignment.subjectId}`)
                    }
                    let missingCurriculumAssignments = 0
                    for (const schoolClass of classes) {
                              const curriculum = await api(`/api/core-subjects?academicYearId=${encodeURIComponent(year.id)}&classId=${encodeURIComponent(schoolClass.id)}`)
                              const subjectIdsForClass = Array.isArray(curriculum.subjectIds) ? curriculum.subjectIds : []
                              if (!subjectIdsForClass.length) throw new Error(`Preflight: ${schoolClass.name} has no configured curriculum.`)
                              for (const subjectId of subjectIdsForClass) {
                                        if (!subjectIds.has(subjectId)) throw new Error(`Preflight: curriculum for ${schoolClass.name} references unknown subject ${subjectId}.`)
                                        if (!assignmentKeys.has(`${schoolClass.id}:${subjectId}`)) missingCurriculumAssignments++
                              }
                    }
                    const leadershipAccounts = rows(await api("/api/settings/users"), ["users"], "/api/settings/users")
                    const expectedLeadership = [
                              { email: "sim.deputy-1@performance.test", role: "deputy" },
                              ...classes.map((item, index) => ({ email: `sim.class-head-${index + 1}@performance.test`, role: "head_of_class" })),
                              ...departments.map((item, index) => ({ email: `sim.department-head-${index + 1}@performance.test`, role: "head_of_department" })),
                    ]
                    const leadershipProblems = []
                    for (const expectedAccount of expectedLeadership) {
                              const account = leadershipAccounts.find((item) => item.email?.toLowerCase() === expectedAccount.email)
                              if (!account) leadershipProblems.push(`missing ${expectedAccount.email}`)
                              else if (account.schoolRole !== expectedAccount.role || account.provisioningStatus !== "active" || account.banned) leadershipProblems.push(`invalid ${expectedAccount.email}`)
                    }
                    if (leadershipProblems.length) throw new Error(`Preflight: leadership accounts are not ready: ${leadershipProblems.join(", ")}.`)
                    const timetableConfig = await api("/api/settings/timetable")
                    if (timetableConfig.migrationPending) throw new Error("Preflight: timetable database migrations are pending.")
                    log("preflight", `READ-ONLY PREFLIGHT PASSED. ${expectedLeadership.length} leadership accounts ready; ${assignmentRows.length} year-scoped assignments verified; ${missingCurriculumAssignments} curriculum assignments are missing and will be added; timetable enabled=${Boolean(timetableConfig.timetableEnabled)}. No school records, staff, portals, timetable, attendance, grades, promotions, or certificates were created or changed.`)
                    return
          }

          if (manifest.completed.leadershipAssignments !== true) {
                    await ensureLeadership(classes, departments, year)
                    manifest.completed.leadershipAssignments = true
                    checkpoint(true)
          } else {
                    log("resume", "Leadership assignments already checkpointed; skipping provisioning and assignment writes.")
          }
          await ensurePortalAccounts()
          const assignments = await ensureAssignments(classes, subjects, year)
          manifest.completed.teacherAssignmentsVerified = true
          checkpoint(true)

          const slots = await ensureTimetable(classes, assignments, year)
          manifest.completed.timetableVerified = true
          checkpoint(true)

          if (!slots.length) throw new Error("No timetable slots are available to generate school-day sessions.")

          await simulateAttendance(year, classes, enrollments)

          await ensureAssessmentsAndGrades(classes, assignments, enrollments, year)

          await completeResultsAndCertificates(year, enrollments, classes)

          await verifyReports(year)



          const yearHasEnded = localDateString() >= year.endDate
          manifest.completed.fullYearSimulation = Boolean(
                    yearHasEnded
                    && manifest.completed.attendanceComplete
                    && manifest.completed.assessmentsAndGrades
                    && manifest.completed.resultsAndCertificates
                    && manifest.completed.notificationsGenerated === true
          )
          manifest.completed.notifications = false
          if (!manifest.completed.fullYearSimulation) {
                    manifest.coverageLimitations ??= {}
                    manifest.coverageLimitations.fullYearSimulationPending = `The configured academic year ends on ${year.endDate}. Future attendance, future assessment grades, and year-end progression remain deferred until their dates.`
          } else {
                    delete manifest.coverageLimitations?.fullYearSimulationPending
          }

          manifest.counts.classes = classes.length

          manifest.counts.subjects = subjects.length

          manifest.counts.departments = departments.length

          manifest.counts.enrollments = enrollments.length

          manifest.counts.assignments = assignments.length

          manifest.counts.weeklyTimetableSlots = slots.length

          manifest.counts.academicYearDays = schoolDates(year.startDate, year.endDate).length

          manifest.completed.academicYearClosed = false

          checkpoint(true)

          console.log("Seeding pass completed through the current date. Future dates and notification coverage remain explicitly incomplete.")

          if (manifest.credentialRecoveryRequired?.length) {

                    log("credentials", `${manifest.credentialRecoveryRequired.length} pre-existing/recovered accounts need the application's normal credential recovery workflow; no passwords were reset.`)

          }

}



main().catch((error) => {

          console.error("Full academic-year seeding failed:", error.message)

          if (!PREFLIGHT_ONLY) checkpoint(true)

          process.exitCode = 1

})
