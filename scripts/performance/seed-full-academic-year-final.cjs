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
const SIMULATION_DATE = process.env.PERF_SIMULATION_DATE?.trim() || null
const CLOSE_ACADEMIC_YEAR = process.env.PERF_CLOSE_ACADEMIC_YEAR === "YES"

const CREATE_PORTAL_ACCOUNTS = false // Deliberately disabled: portal accounts are excluded from this simulation.

const LOCAL_EMAIL_SINK_CONFIRMED = process.env.PERF_LOCAL_EMAIL_SINK === "YES"


const REQUEST_CONCURRENCY = Number(process.env.PERF_REQUEST_CONCURRENCY || 4)
const SQLITE_INSERT_BATCH_SIZE = 100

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

          const retryDelays = [25, 50, 100, 200, 400, 800]
          for (let attempt = 0; ; attempt++) {
                    try {
                              fs.renameSync(temporary, file)
                              return
                    } catch (error) {
                              if (!fs.existsSync(temporary) && fs.existsSync(file)) return
                              if (!["EPERM", "EACCES", "EBUSY"].includes(error.code) || attempt >= retryDelays.length) throw error
                              Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, retryDelays[attempt])
                    }
          }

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
let sessionAttendanceInsertTransaction = null
let classSessionInsertTransaction = null
let gradeInsertTransaction = null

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

                    const sessionAttendanceColumns = new Set(db.prepare("PRAGMA table_info(session_student_attendance)").all().map((column) => column.name))
                    const requiredSessionAttendanceColumns = ["id", "session_id", "student_enrollment_id", "status", "note", "recorded_by", "recorded_at"]
                    const missingSessionAttendanceColumns = requiredSessionAttendanceColumns.filter((column) => !sessionAttendanceColumns.has(column))
                    if (missingSessionAttendanceColumns.length) throw new Error(`session_student_attendance is missing required columns: ${missingSessionAttendanceColumns.join(", ")}`)
                    const sessionAttendanceUniqueKeys = db.prepare("PRAGMA index_list(session_student_attendance)").all()
                              .filter((index) => Number(index.unique) === 1)
                              .map((index) => db.prepare(`PRAGMA index_info(${JSON.stringify(index.name)})`).all().map((column) => column.name))
                    if (!sessionAttendanceUniqueKeys.some((columns) =>
                              columns.length === 2
                              && columns[0] === "session_id"
                              && columns[1] === "student_enrollment_id")) {
                              throw new Error("session_student_attendance table does not have the expected unique key (session_id, student_enrollment_id); refusing direct writes.")
                    }

                    const classSessionColumns = new Set(db.prepare("PRAGMA table_info(class_sessions)").all().map((column) => column.name))
                    const requiredClassSessionColumns = [
                              "id", "timetable_slot_id", "academic_year_id", "class_id", "subject_id",
                              "scheduled_teacher_id", "actual_teacher_id", "session_date", "start_time",
                              "end_time", "status", "cancellation_reason", "created_at", "updated_at",
                    ]
                    const missingClassSessionColumns = requiredClassSessionColumns.filter((column) => !classSessionColumns.has(column))
                    if (missingClassSessionColumns.length) throw new Error(`class_sessions is missing required columns: ${missingClassSessionColumns.join(", ")}`)
                    const classSessionUniqueKeys = db.prepare("PRAGMA index_list(class_sessions)").all()
                              .filter((index) => Number(index.unique) === 1)
                              .map((index) => db.prepare(`PRAGMA index_info(${JSON.stringify(index.name)})`).all().map((column) => column.name))
                    if (!classSessionUniqueKeys.some((columns) =>
                              columns.length === 2
                              && columns[0] === "timetable_slot_id"
                              && columns[1] === "session_date")) {
                              throw new Error("class_sessions table does not have the expected unique key (timetable_slot_id, session_date); refusing direct writes.")
                    }

                    const gradeColumns = new Set(db.prepare("PRAGMA table_info(grades)").all().map((column) => column.name))
                    const requiredGradeColumns = ["id", "student_enrollment_id", "test_id", "exam_id", "score", "note", "updated_at"]
                    const missingGradeColumns = requiredGradeColumns.filter((column) => !gradeColumns.has(column))
                    if (missingGradeColumns.length) throw new Error(`grades is missing required columns: ${missingGradeColumns.join(", ")}`)
                    const notificationColumns = new Set(db.prepare("PRAGMA table_info(notifications)").all().map((column) => column.name))
                    const requiredNotificationColumns = ["id", "recipient_user_id", "title", "message", "type", "is_read", "created_at"]
                    const missingNotificationColumns = requiredNotificationColumns.filter((column) => !notificationColumns.has(column))
                    if (missingNotificationColumns.length) throw new Error(`notifications is missing required columns: ${missingNotificationColumns.join(", ")}`)
                    const gradeUniqueKeys = db.prepare("PRAGMA index_list(grades)").all()
                              .filter((index) => Number(index.unique) === 1)
                              .map((index) => db.prepare(`PRAGMA index_info(${JSON.stringify(index.name)})`).all().map((column) => column.name))
                    if (!gradeUniqueKeys.some((columns) => columns.length === 2 && columns[0] === "student_enrollment_id" && columns[1] === "test_id")
                              || !gradeUniqueKeys.some((columns) => columns.length === 2 && columns[0] === "student_enrollment_id" && columns[1] === "exam_id")) {
                              throw new Error("grades table is missing the expected assessment/enrollment unique keys; refusing direct writes.")
                    }

                    const auditColumns = new Set(db.prepare("PRAGMA table_info(class_session_audit_logs)").all().map((column) => column.name))
                    const requiredAuditColumns = ["id", "session_id", "actor_user_id", "action", "details", "created_at"]
                    const missingAuditColumns = requiredAuditColumns.filter((column) => !auditColumns.has(column))
                    if (missingAuditColumns.length) throw new Error(`class_session_audit_logs is missing required columns: ${missingAuditColumns.join(", ")}`)

                    const foreignKeysEnabled = Number(db.pragma("foreign_keys", { simple: true })) === 1
                    if (!foreignKeysEnabled) throw new Error("SQLite foreign-key enforcement could not be enabled.")

                    attendanceInsertTransaction = db.transaction((records) => {
                              let inserted = 0
                              const conflicts = []
                              for (let offset = 0; offset < records.length; offset += SQLITE_INSERT_BATCH_SIZE) {
                                        const batch = records.slice(offset, offset + SQLITE_INSERT_BATCH_SIZE)
                                        const valuesSql = batch.map(() => "(?, ?, ?, ?, ?, ?)").join(", ")
                                        const values = batch.flatMap((record) => [
                                                  crypto.randomUUID(),
                                                  record.studentEnrollmentId,
                                                  record.subjectId,
                                                  record.date,
                                                  record.status,
                                                  record.note ?? null,
                                        ])
                                        inserted += db.prepare(`
                                                  INSERT INTO attendance (
                                                            id, student_enrollment_id, subject_id, date, status, note
                                                  ) VALUES ${valuesSql}
                                                  ON CONFLICT(student_enrollment_id, subject_id, date) DO NOTHING
                                        `).run(...values).changes
                              }
                              const placeholders = records.map(() => "?").join(",")
                              const persistedRows = db.prepare(`
                                        SELECT student_enrollment_id, status FROM attendance
                                        WHERE subject_id = ? AND date = ? AND student_enrollment_id IN (${placeholders})
                              `).all(records[0].subjectId, records[0].date, ...records.map((record) => record.studentEnrollmentId))
                              const persistedByEnrollment = new Map(persistedRows.map((record) => [record.student_enrollment_id, record.status]))
                              for (const record of records) {
                                        const persistedStatus = persistedByEnrollment.get(record.studentEnrollmentId)
                                        if (!persistedStatus) {
                                                  conflicts.push(`${record.studentEnrollmentId}:${record.subjectId}:${record.date}:missing`)
                                        } else if (persistedStatus !== record.status) {
                                                  conflicts.push(`${record.studentEnrollmentId}:${record.subjectId}:${record.date}:status=${persistedStatus},expected=${record.status}`)
                                        }
                              }
                              return { inserted, existing: records.length - inserted, conflicts }
                    })

                    const insertSessionAudit = db.prepare(`
                              INSERT INTO class_session_audit_logs (
                                        id, session_id, actor_user_id, action, details, created_at
                              ) VALUES (
                                        @id, @sessionId, @actorUserId, 'student_attendance_saved', @details, @createdAt
                              )
                    `)
                    sessionAttendanceInsertTransaction = db.transaction(({ records, actorUserId, recordedAt }) => {
                              let inserted = 0
                              const conflicts = []
                              const insertedBySession = new Map()
                              const sessionIds = [...new Set(records.map((record) => record.sessionId))]
                              const statusBySession = new Map(sessionIds.map((sessionId) => [sessionId, new Map()]))
                              if (records.length === 0) return { inserted, existing: 0, conflicts, statusBySession }

                              const placeholders = sessionIds.map(() => "?").join(",")
                              const readSessionRows = db.prepare(`
                                        SELECT session_id, student_enrollment_id, status
                                        FROM session_student_attendance
                                        WHERE session_id IN (${placeholders})
                              `)
                              const existingRows = readSessionRows.all(...sessionIds)
                              const existingKeys = new Set(existingRows.map((row) => `${row.session_id}\u0000${row.student_enrollment_id}`))
                              const seenKeys = new Set()
                              for (const record of records) {
                                        const key = `${record.sessionId}\u0000${record.studentEnrollmentId}`
                                        if (!existingKeys.has(key) && !seenKeys.has(key)) {
                                                  insertedBySession.set(record.sessionId, (insertedBySession.get(record.sessionId) || 0) + 1)
                                        }
                                        seenKeys.add(key)
                              }

                              for (let offset = 0; offset < records.length; offset += SQLITE_INSERT_BATCH_SIZE) {
                                        const batch = records.slice(offset, offset + SQLITE_INSERT_BATCH_SIZE)
                                        const valuesSql = batch.map(() => "(?, ?, ?, ?, ?, ?, ?)").join(", ")
                                        const values = batch.flatMap((record) => [
                                                  crypto.randomUUID(),
                                                  record.sessionId,
                                                  record.studentEnrollmentId,
                                                  record.status,
                                                  record.note ?? null,
                                                  actorUserId,
                                                  recordedAt,
                                        ])
                                        inserted += db.prepare(`
                                                  INSERT INTO session_student_attendance (
                                                            id, session_id, student_enrollment_id, status, note, recorded_by, recorded_at
                                                  ) VALUES ${valuesSql}
                                                  ON CONFLICT(session_id, student_enrollment_id) DO NOTHING
                                        `).run(...values).changes
                              }
                              const persistedRows = readSessionRows.all(...sessionIds)
                              for (const row of persistedRows) {
                                        statusBySession.get(row.session_id)?.set(row.student_enrollment_id, row.status)
                              }
                              for (const record of records) {
                                        const persistedStatus = statusBySession.get(record.sessionId)?.get(record.studentEnrollmentId)
                                        if (!persistedStatus) conflicts.push(`${record.sessionId}:${record.studentEnrollmentId}:missing`)
                              }
                              const expectedInserted = [...insertedBySession.values()].reduce((sum, count) => sum + count, 0)
                              if (inserted !== expectedInserted) throw new Error(`Session attendance insert count mismatch: expected ${expectedInserted}, inserted ${inserted}.`)
                              for (const [sessionId, count] of insertedBySession) {
                                        if (count > 0) {
                                                  insertSessionAudit.run({
                                                            id: crypto.randomUUID(),
                                                            sessionId,
                                                            actorUserId,
                                                            details: JSON.stringify({ count }),
                                                            createdAt: recordedAt,
                                                  })
                                        }
                              }
                              return { inserted, existing: records.length - inserted, conflicts, statusBySession }
                    })

                    const readClassSessions = db.prepare(`
                              SELECT id, timetable_slot_id, academic_year_id, class_id, subject_id,
                                        scheduled_teacher_id, actual_teacher_id, session_date, start_time,
                                        end_time, status, cancellation_reason, created_at, updated_at
                              FROM class_sessions
                              WHERE academic_year_id = ? AND session_date = ?
                    `)
                    classSessionInsertTransaction = db.transaction(({ records, academicYearId, date }) => {
                              let inserted = 0
                              const batchSize = Math.floor(900 / requiredClassSessionColumns.length)
                              for (let offset = 0; offset < records.length; offset += batchSize) {
                                        const batch = records.slice(offset, offset + batchSize)
                                        const valuesSql = batch.map(() => "(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").join(", ")
                                        const now = new Date().toISOString()
                                        const values = batch.flatMap((slot) => [
                                                  crypto.randomUUID(),
                                                  slot.id,
                                                  academicYearId,
                                                  slot.classId,
                                                  slot.subjectId,
                                                  slot.teacherId,
                                                  slot.teacherId,
                                                  date,
                                                  slot.startTime,
                                                  slot.endTime,
                                                  "scheduled",
                                                  null,
                                                  now,
                                                  now,
                                        ])
                                        inserted += db.prepare(`
                                                  INSERT INTO class_sessions (
                                                            id, timetable_slot_id, academic_year_id, class_id, subject_id,
                                                            scheduled_teacher_id, actual_teacher_id, session_date,
                                                            start_time, end_time, status, cancellation_reason, created_at, updated_at
                                                  ) VALUES ${valuesSql}
                                                  ON CONFLICT(timetable_slot_id, session_date) DO NOTHING
                                        `).run(...values).changes
                              }
                              const sessions = readClassSessions.all(academicYearId, date).map((row) => ({
                                        id: row.id,
                                        timetableSlotId: row.timetable_slot_id,
                                        academicYearId: row.academic_year_id,
                                        classId: row.class_id,
                                        subjectId: row.subject_id,
                                        scheduledTeacherId: row.scheduled_teacher_id,
                                        actualTeacherId: row.actual_teacher_id,
                                        sessionDate: row.session_date,
                                        startTime: row.start_time,
                                        endTime: row.end_time,
                                        status: row.status,
                                        cancellationReason: row.cancellation_reason,
                                        createdAt: row.created_at,
                                        updatedAt: row.updated_at,
                              }))
                              return { inserted, sessions }
                    })

                    gradeInsertTransaction = db.transaction(({ records, assessmentId, academicYearId, classId, maxScore, type }) => {
                              if (records.length === 0) return { inserted: 0, enrollmentIds: new Set() }
                              if (type !== "test" && type !== "exam") throw new Error(`Unsupported grade assessment type: ${type}.`)

                              const assessmentTable = type === "test" ? "tests" : "exams"
                              const assessmentColumn = type === "test" ? "test_id" : "exam_id"
                              const assessment = db.prepare(`
                                        SELECT class_id, academic_year_id, max_score
                                        FROM ${assessmentTable}
                                        WHERE id = ?
                              `).get(assessmentId)
                              if (!assessment || assessment.academic_year_id !== academicYearId
                                        || assessment.class_id !== classId || Number(assessment.max_score) !== Number(maxScore)) {
                                        throw new Error(`Grade assessment ${assessmentId} does not match the requested class, year, and maximum score.`)
                              }

                              const enrollmentIds = new Set()
                              for (let offset = 0; offset < records.length; offset += SQLITE_INSERT_BATCH_SIZE) {
                                        const batch = records.slice(offset, offset + SQLITE_INSERT_BATCH_SIZE)
                                        const placeholders = batch.map(() => "?").join(", ")
                                        const enrollments = db.prepare(`
                                                  SELECT id, class_id, academic_year_id
                                                  FROM student_enrollments
                                                  WHERE id IN (${placeholders})
                                        `).all(...batch.map((record) => record.studentEnrollmentId))
                                        for (const enrollment of enrollments) {
                                                  if (enrollment.class_id !== classId || enrollment.academic_year_id !== academicYearId) {
                                                            throw new Error(`Grade enrollment ${enrollment.id} does not match assessment ${assessmentId}.`)
                                                  }
                                                  enrollmentIds.add(enrollment.id)
                                        }
                              }
                              if (enrollmentIds.size !== new Set(records.map((record) => record.studentEnrollmentId)).size) {
                                        throw new Error(`Some grade enrollments for assessment ${assessmentId} do not exist in the target class and year.`)
                              }
                              for (const record of records) {
                                        if (!Number.isInteger(record.score) || record.score < 0 || record.score > Number(maxScore)) {
                                                  throw new Error(`Invalid score for enrollment ${record.studentEnrollmentId} on assessment ${assessmentId}.`)
                                        }
                              }

                              let inserted = 0
                              const insertedEnrollmentIds = new Set()
                              const now = new Date().toISOString()
                              for (let offset = 0; offset < records.length; offset += SQLITE_INSERT_BATCH_SIZE) {
                                        const batch = records.slice(offset, offset + SQLITE_INSERT_BATCH_SIZE)
                                        const valuesSql = batch.map(() => "(?, ?, ?, ?, ?, ?, ?)").join(", ")
                                        const values = batch.flatMap((record) => [
                                                  crypto.randomUUID(),
                                                  record.studentEnrollmentId,
                                                  type === "test" ? assessmentId : null,
                                                  type === "exam" ? assessmentId : null,
                                                  record.score,
                                                  record.note ?? null,
                                                  now,
                                        ])
                                        const insertedRows = db.prepare(`
                                                  INSERT INTO grades (
                                                            id, student_enrollment_id, test_id, exam_id, score, note, updated_at
                                                  ) VALUES ${valuesSql}
                                                  ON CONFLICT(student_enrollment_id, ${assessmentColumn}) DO NOTHING
                                                  RETURNING student_enrollment_id
                                        `).all(...values)
                                        inserted += insertedRows.length
                                        for (const row of insertedRows) insertedEnrollmentIds.add(row.student_enrollment_id)
                              }

                              const readGradeRecipients = db.prepare(`
                                        SELECT user_id
                                        FROM student_users
                                        WHERE student_id = ?
                                        UNION
                                        SELECT parents.user_id
                                        FROM parent_students
                                        INNER JOIN parents ON parents.id = parent_students.parent_id
                                        WHERE parent_students.student_id = ?
                                                  AND parents.user_id IS NOT NULL
                              `)
                              const insertGradeNotification = db.prepare(`
                                        INSERT INTO notifications (
                                                  id, recipient_user_id, title, message, type, is_read, created_at
                                        )
                                        SELECT ?, ?, ?, ?, 'grade', 0, ?
                                        WHERE NOT EXISTS (
                                                  SELECT 1
                                                  FROM notifications
                                                  WHERE recipient_user_id = ? AND title = ? AND message = ?
                                        )
                              `)
                              for (const enrollmentId of insertedEnrollmentIds) {
                                        const enrollment = db.prepare(`
                                                  SELECT student_id
                                                  FROM student_enrollments
                                                  WHERE id = ?
                                        `).get(enrollmentId)
                                        if (!enrollment) throw new Error(`Grade enrollment ${enrollmentId} disappeared before notification creation.`)
                                        const title = "New grade posted"
                                        const message = `A new grade has been posted for assessment ${assessmentId}.`
                                        for (const recipient of readGradeRecipients.all(enrollment.student_id, enrollment.student_id)) {
                                                  if (!recipient.user_id) continue
                                                  insertGradeNotification.run(
                                                            crypto.randomUUID(),
                                                            recipient.user_id,
                                                            title,
                                                            message,
                                                            now,
                                                            recipient.user_id,
                                                            title,
                                                            message,
                                                  )
                                        }
                              }

                              const persistedRows = db.prepare(`
                                        SELECT student_enrollment_id
                                        FROM grades
                                        WHERE ${assessmentColumn} = ?
                              `).all(assessmentId)
                              const persistedEnrollmentIds = new Set(persistedRows.map((row) => row.student_enrollment_id))
                              const missingRecords = records.filter((record) => !persistedEnrollmentIds.has(record.studentEnrollmentId))
                              if (missingRecords.length) throw new Error(`Grade read-back is missing ${missingRecords.length} rows for assessment ${assessmentId}.`)
                              return { inserted, enrollmentIds: persistedEnrollmentIds }
                    })

                    attendanceSqlite = db
                    process.once("exit", () => {
                              try { if (attendanceSqlite?.open) attendanceSqlite.close() } catch {}
                    })
                    log("attendance-db", `Connected to existing Performance Lab database: ${databasePath}. Class sessions, attendance, and grades use guarded insert-only writes with read-back verification; existing records are preserved.`)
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

function insertSessionAttendanceBatch(records, actorUserId) {
          if (!attendanceSqlite || !sessionAttendanceInsertTransaction) openPerformanceLabAttendanceDatabase()
          return sessionAttendanceInsertTransaction.immediate({
                    records,
                    actorUserId,
                    recordedAt: new Date().toISOString(),
          })
}

function insertClassSessions(date, academicYearId, slots) {
          if (!attendanceSqlite || !classSessionInsertTransaction) openPerformanceLabAttendanceDatabase()
          return classSessionInsertTransaction.immediate({ records: slots, academicYearId, date })
}

function gradeDatabaseColumn(type) {
          if (type === "test") return "test_id"
          if (type === "exam") return "exam_id"
          throw new Error(`Unsupported grade assessment type: ${type}.`)
}

function readGradeEnrollmentIds(assessmentId, type) {
          if (!attendanceSqlite) openPerformanceLabAttendanceDatabase()
          const column = gradeDatabaseColumn(type)
          return new Set(attendanceSqlite.prepare(`
                    SELECT student_enrollment_id
                    FROM grades
                    WHERE ${column} = ?
          `).all(assessmentId).map((row) => row.student_enrollment_id))
}

function insertGradeRows(records, assessment) {
          if (!attendanceSqlite || !gradeInsertTransaction) openPerformanceLabAttendanceDatabase()
          return gradeInsertTransaction.immediate({
                    records,
                    assessmentId: assessment.id,
                    academicYearId: assessment.academicYearId,
                    classId: assessment.classId,
                    maxScore: assessment.maxScore,
                    type: assessment.type,
          })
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

function localDateString(date) {
          if (date === undefined && SIMULATION_DATE) return SIMULATION_DATE
          date = date || new Date()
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

function expectedSessionsForDate(date, year, timetableSlots) {
          const weekday = new Date(`${date}T12:00:00Z`).getUTCDay()
          return timetableSlots.filter((slot) =>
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

function ensureSessionsForDate(date, year, timetableSlots) {
          const expectedSlots = expectedSessionsForDate(date, year, timetableSlots)
          if (!expectedSlots.length) throw new Error(`No active timetable slots exist for ${date}; check weekday configuration and the existing timetable.`)

          const { inserted, sessions } = insertClassSessions(date, year.id, expectedSlots)
          log("sessions", `${date}: inserted ${inserted} sessions; preserved ${expectedSlots.length - inserted} existing sessions.`)
          return verifyExpectedSessionSet(date, year, sessions, expectedSlots)
}

async function simulateAttendance(year, classes, enrollments, actorUserId, timetableSlots) {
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
          // safely replays that day; both attendance stores use insert-only writes
          // and read-back verification in the dedicated test-school database.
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
                    manifest.counts.sessionAttendanceRecordsExisting = 0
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
          let sessionRowsExisting = Number(manifest.counts.sessionAttendanceRecordsExisting || 0)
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
                    const sessions = ensureSessionsForDate(date, year, timetableSlots)
                    const classAttendance = new Map()
                    const sessionRecords = []

                    for (const schoolClass of classes) {
                              const classSessions = sessions
                                        .filter((item) => item.classId === schoolClass.id && item.academicYearId === year.id)
                                        .sort((a, b) => String(a.startTime).localeCompare(String(b.startTime)))
                              if (classSessions.length === 0) throw new Error(`No timetable sessions exist for ${schoolClass.name} on ${date}.`)
                              const expected = byClass.get(schoolClass.id)
                              classAttendance.set(schoolClass.id, { classSessions, expected })

                              for (const session of classSessions) {
                                        if (session.status === "cancelled") continue
                                        sessionRecords.push(...expected.map((enrollment) => ({
                                                  sessionId: session.id,
                                                  studentEnrollmentId: enrollment.id,
                                                  status: attendanceStatus(`${enrollment.id}:${date}:${session.subjectId}`),
                                                  note: null,
                                        })))
                              }
                    }

                    sessionRowsObserved += sessionRecords.length
                    const sessionResult = insertSessionAttendanceBatch(sessionRecords, actorUserId)
                    if (sessionResult.conflicts.length) {
                              throw new Error(`Session attendance reconciliation failed for ${date}. Existing marks were preserved. Examples: ${sessionResult.conflicts.slice(0, 5).join("; ")}`)
                    }
                    sessionRowsCreated += sessionResult.inserted
                    sessionRowsExisting += sessionResult.existing
                    if (sessionResult.inserted) markMutation()
                    processedSessions += sessions.filter((session) => session.status !== "cancelled").length

                    for (const schoolClass of classes) {
                              const { classSessions, expected } = classAttendance.get(schoolClass.id)
                              const legacySubjectSessions = new Map()
                              for (const session of classSessions) {
                                        if (session.status === "cancelled") continue
                                        const statusByEnrollment = sessionResult.statusBySession.get(session.id)
                                        if (!statusByEnrollment) throw new Error(`Session attendance read-back is missing ${date}, session ${session.id}.`)
                                        if (!legacySubjectSessions.has(session.subjectId)) {
                                                  legacySubjectSessions.set(session.subjectId, statusByEnrollment)
                                        }
                              }

                              // Keep legacy attendance aligned with the session roster without overwriting prior marks.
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
                              manifest.counts.sessionAttendanceRecordsExisting = sessionRowsExisting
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
                              log("attendance", `${dateIndex + 1}/${dates.length} school days through ${date}; ${processedSessions} sessions, ${sessionRowsCreated} new session marks (${sessionRowsExisting} already existed), ${legacyRowsCreated} legacy rows inserted (${legacyRowsExisting} already existed).`)
                    }
          }

          manifest.counts.attendanceSchoolDays = dates.length
          manifest.counts.attendanceSessions = processedSessions
          manifest.counts.sessionAttendanceRecordsObserved = sessionRowsObserved
          manifest.counts.sessionAttendanceRecordsCreated = sessionRowsCreated
          manifest.counts.sessionAttendanceRecordsExisting = sessionRowsExisting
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

                    const existingEnrollmentIds = readGradeEnrollmentIds(assessmentId, type)
                    const missing = roster.filter((enrollment) => !existingEnrollmentIds.has(enrollment.id))
                    const gradeForEnrollment = (enrollment) => {
                              const maxScore = assessment.item.maxScore
                              const score = Math.max(0, Math.min(maxScore, Math.round(maxScore * (0.45 + stableNumber(`${assessmentId}:${enrollment.id}`, 56) / 100))))
                              return {
                                        studentEnrollmentId: enrollment.id,
                                        score,
                                        note: "Recorded through the academic-year simulation",
                              }
                    }
                    const gradeRecords = missing.map(gradeForEnrollment)
                    if (gradeRecords.length) {
                              insertGradeRows(gradeRecords, {
                                        ...assessment.item,
                                        type,
                              })
                    }

                    mutationCount += missing.length

                    if (missing.length) checkpoint(true)

                    const persistedEnrollmentIds = readGradeEnrollmentIds(assessmentId, type)
                    const incompleteEnrollmentIds = roster.filter((enrollment) => !persistedEnrollmentIds.has(enrollment.id))
                    if (incompleteEnrollmentIds.length) {
                              throw new Error(`Assessment ${assessmentId} is incomplete: ${roster.length - incompleteEnrollmentIds.length}/${roster.length} grade rows persisted.`)
                    }
                    manifest.completedAssessments[assessmentKey] = {
                              rosterFingerprint,
                              gradeCount: persistedEnrollmentIds.size,
                              completedAt: new Date().toISOString(),
                    }
                    allGrades.push({ assessmentId, gradeCount: persistedEnrollmentIds.size, assessmentDate })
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

function isValidISODate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false
    const parsed = new Date(`${value}T00:00:00.000Z`)
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

async function verifyAcademicYearClosed(year, expectedEnrollmentCount, closeResponse = null) {
    const years = rows(await api("/api/academic-years"), ["academicYears"], "/api/academic-years")
    const closedYear = years.find((item) => item.id === year.id)
    const activeYears = years.filter((item) => item.isActive)
    if (!closedYear || closedYear.isActive || activeYears.length !== 1) {
        throw new Error(`Year closure verification failed: expected ${year.name} closed and exactly one active academic year.`)
    }

    const nextYear = activeYears[0]
    const yearNameParts = year.name.match(/^(\d{4})\/(\d{4})$/)
    if (!yearNameParts) throw new Error(`Year closure verification failed: ${year.name} does not use the expected YYYY/YYYY format.`)
    const nextStartYear = Number(yearNameParts[1]) + 1
    const nextEndYear = Number(yearNameParts[2]) + 1
    const expectedNextYear = {
        name: `${nextStartYear}/${nextEndYear}`,
        startDate: `${nextStartYear}-01-01`,
        endDate: `${nextEndYear}-12-31`,
    }
    if (nextYear.name !== expectedNextYear.name
        || nextYear.startDate !== expectedNextYear.startDate
        || nextYear.endDate !== expectedNextYear.endDate) {
        throw new Error(`Year closure verification failed: active year ${nextYear.name} does not match expected rollover ${expectedNextYear.name} (${expectedNextYear.startDate} through ${expectedNextYear.endDate}).`)
    }

    const allEnrollments = rows(await api("/api/enrollments"), ["enrollments"], "/api/enrollments")
    const oldYearEnrollments = allEnrollments.filter((item) => item.academicYearId === year.id)
    const nextYearEnrollments = allEnrollments.filter((item) => item.academicYearId === nextYear.id)
    if (oldYearEnrollments.length !== expectedEnrollmentCount) {
        throw new Error(`Year closure verification failed: ${oldYearEnrollments.length} historical enrollments remain; expected ${expectedEnrollmentCount}.`)
    }

    const promotion = await api(`/api/promotion?academicYearId=${encodeURIComponent(year.id)}`)
    if (!promotion?.success || !Array.isArray(promotion.results) || promotion.results.length !== expectedEnrollmentCount) {
        throw new Error("Year closure verification failed: finalized promotion results could not be read for every student.")
    }
    const rollover = promotion.results.reduce((totals, item) => {
        const decision = item.decision?.finalDecision
        if (decision === "promote") totals.promoted++
        else if (decision === "retain") totals.retained++
        else if (decision === "graduate") totals.graduated++
        else throw new Error(`Year closure verification failed: invalid final decision for enrollment ${item.decision?.studentId || "unknown"}.`)
        return totals
    }, { promoted: 0, retained: 0, graduated: 0 })
    if (rollover.promoted + rollover.retained + rollover.graduated !== expectedEnrollmentCount
        || nextYearEnrollments.length !== rollover.promoted + rollover.retained) {
        throw new Error(`Year closure verification failed: next-year enrollments ${nextYearEnrollments.length} do not match promotion outcomes.`)
    }
    if (closeResponse?.rollover
        && (closeResponse.rollover.totalStudents !== expectedEnrollmentCount
            || closeResponse.rollover.promoted !== rollover.promoted
            || closeResponse.rollover.retained !== rollover.retained
            || closeResponse.rollover.graduated !== rollover.graduated)) {
        throw new Error("Year closure verification failed: rollover totals differ from the close response.")
    }

    manifest.counts.rolloverPromoted = rollover.promoted
    manifest.counts.rolloverRetained = rollover.retained
    manifest.counts.rolloverGraduated = rollover.graduated
    manifest.counts.nextYearEnrollments = nextYearEnrollments.length
    manifest.completed.academicYearClosed = true
    manifest.completed.academicYearClosureVerified = true
    manifest.completed.fullYearSimulation = Boolean(
        manifest.completed.attendanceComplete
        && manifest.completed.assessmentsAndGrades
        && manifest.completed.resultsAndCertificates
    )
    manifest.completed.notifications = false
    manifest.closedAcademicYear = {
        id: closedYear.id,
        name: closedYear.name,
        nextAcademicYearId: nextYear.id,
        nextAcademicYearName: nextYear.name,
    }
    delete manifest.coverageLimitations?.promotionAndCompletionCertificates
    if (manifest.completed.fullYearSimulation) {
        delete manifest.coverageLimitations?.fullYearSimulationPending
    }
    if (!PREFLIGHT_ONLY) checkpoint(true)
    log("closure", `Verified ${closedYear.name} closed; ${nextYear.name} is active with ${nextYearEnrollments.length} rollover enrollments.`)
}

async function closeAcademicYear(year, enrollmentCount) {
    if (!CLOSE_ACADEMIC_YEAR) return
    if (localDateString() < year.endDate) {
        throw new Error(`Year closure refused: simulation date ${localDateString()} is before year end ${year.endDate}.`)
    }
    if (!manifest.completed.attendanceComplete
        || !manifest.completed.assessmentsAndGrades
        || Number(manifest.counts.futureAssessmentsPending || 0) > 0
        || !manifest.completed.resultsAndCertificates) {
        throw new Error("Year closure refused: attendance, assessments/grades, and year-end promotion/certificate processing must all be complete.")
    }

    const result = await api("/api/promotion", {
        method: "POST",
        body: { academicYearId: year.id, action: "close" },
    })
    if (!result?.success || result.action !== "close" || result.academicYear?.id !== year.id) {
        throw new Error(`Academic year close did not complete: ${result?.message || result?.error || "unexpected response"}.`)
    }

    manifest.completed.academicYearClosed = true
    manifest.closeResponse = result
    checkpoint(true)
    await verifyAcademicYearClosed(year, enrollmentCount, result)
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
          if (CLOSE_ACADEMIC_YEAR && CONFIRM !== "YES") throw new Error("Safety stop: set PERF_FULL_YEAR_CONFIRM=YES to confirm academic-year closure.")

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
          const checkpointedYear = years.find((item) => item.id === manifest.academicYearId)
          if (checkpointedYear && !checkpointedYear.isActive) {
                    if (!CLOSE_ACADEMIC_YEAR) throw new Error(`The checkpointed academic year ${checkpointedYear.name} is already closed; set PERF_CLOSE_ACADEMIC_YEAR=YES only to verify and resume closure bookkeeping.`)
                    if (checkpointedYear.startDate !== "2026-01-01" || checkpointedYear.endDate !== "2027-12-31") {
                              throw new Error("The closed checkpointed year does not match the configured Performance Lab academic year.")
                    }
                    await verifyAcademicYearClosed(checkpointedYear, Number(manifest.counts.enrollments || 0), manifest.closeResponse || null)
                    return
          }
          const year = activeYears[0]
          if (year.startDate !== "2026-01-01" || year.endDate !== "2027-12-31") {
                    throw new Error(`Safety stop: expected academic year 2026-01-01 through 2027-12-31; received ${year.startDate} through ${year.endDate}.`)
          }

          const actualToday = localDateString(new Date())
          if (SIMULATION_DATE && !isValidISODate(SIMULATION_DATE)) {
                    throw new Error("PERF_SIMULATION_DATE must be a valid YYYY-MM-DD date.")
          }
          if (SIMULATION_DATE && SIMULATION_DATE < actualToday) {
                    throw new Error("PERF_SIMULATION_DATE cannot move the simulation clock backwards.")
          }
          if (SIMULATION_DATE && SIMULATION_DATE > year.endDate) {
                    throw new Error(`PERF_SIMULATION_DATE cannot be later than the academic year end ${year.endDate}.`)
          }
          if (SIMULATION_DATE && SIMULATION_DATE > actualToday
                    && (!CLOSE_ACADEMIC_YEAR || SIMULATION_DATE !== year.endDate)) {
                    throw new Error(`Future-date simulation is allowed only through ${year.endDate} together with PERF_CLOSE_ACADEMIC_YEAR=YES.`)
          }
          if (CLOSE_ACADEMIC_YEAR && localDateString() < year.endDate) {
                    throw new Error(`Year closure requires a simulation date at or after ${year.endDate}. Set PERF_SIMULATION_DATE=${year.endDate} only for this dedicated test school.`)
          }
          if (SIMULATION_DATE) log("simulation", `Using explicit simulation date ${SIMULATION_DATE}; actual local date is ${actualToday}.`)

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
                    futureAttendance: SIMULATION_DATE
                              ? `Future student attendance dates are explicitly simulated through ${SIMULATION_DATE}; records are synthetic test data.`
                              : "Student attendance is generated only through the current local date; future school days are intentionally left untouched.",
                    futureGrades: SIMULATION_DATE
                              ? `Future assessment grades are explicitly simulated through ${SIMULATION_DATE}; records are synthetic test data.`
                              : "Grades are created only when the associated test/exam date has arrived; future-dated assessments remain ungraded.",
                    holidays: "No academic-holiday/calendar table or API exists; non-school dates are limited to PERF_SCHOOL_WEEKDAYS (default Sunday-Thursday).",
                    rooms: "The timetable schema has no room field.",
                    schoolCompletion: "School-completion certificates are issued only for students the application marks eligible after finalized promotion decisions.",
                    portalAccounts: "Portal account creation is intentionally disabled; existing portal accounts, credentials, and manifest entries are untouched.",
                    portalNotifications: "New grades create the same in-app notification records for existing linked student/parent portal recipients in the guarded grade transaction; end-to-end delivery is not verified and no portal accounts are created.",
                    holidays: "No holiday/calendar API is used by this Seeder. School days are derived only from PERF_SCHOOL_WEEKDAYS; configured holidays cannot be excluded without an existing supported API.",
                    promotionAndCompletionCertificates: "Promotion decisions and SCHOOL_COMPLETION certificates are processed at year end; closing the year additionally requires PERF_CLOSE_ACADEMIC_YEAR=YES.",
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

          if (!principal?.id) throw new Error("The authenticated principal account could not be resolved for attendance audit records.")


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

          await simulateAttendance(year, classes, enrollments, principal.id, slots)

          await ensureAssessmentsAndGrades(classes, assignments, enrollments, year)

          await completeResultsAndCertificates(year, enrollments, classes)

          await verifyReports(year)

          await closeAcademicYear(year, enrollments.length)


          const yearHasEnded = localDateString() >= year.endDate
          manifest.completed.fullYearSimulation = Boolean(
                    yearHasEnded
                    && manifest.completed.attendanceComplete
                    && manifest.completed.assessmentsAndGrades
                    && manifest.completed.resultsAndCertificates
                    && manifest.completed.academicYearClosed
          )
          manifest.completed.notifications = false
          if (!manifest.completed.fullYearSimulation) {
                    manifest.coverageLimitations ??= {}
                    manifest.coverageLimitations.fullYearSimulationPending = `Full-year completion requires attendance, assessment grades, promotion/certificates, and the explicit academic-year close through ${year.endDate}.`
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

          manifest.completed.academicYearClosed = Boolean(manifest.completed.academicYearClosed)

          checkpoint(true)

          console.log(manifest.completed.fullYearSimulation
                    ? "Full-year simulation and academic-year close verified. Grade notifications are queued for existing linked portal recipients; delivery is not verified."
                    : `Seeding pass completed through ${localDateString()}; full-year completion and year closure are still pending.`)

          if (manifest.credentialRecoveryRequired?.length) {

                    log("credentials", `${manifest.credentialRecoveryRequired.length} pre-existing/recovered accounts need the application's normal credential recovery workflow; no passwords were reset.`)

          }

}



main().catch((error) => {

          console.error("Full academic-year seeding failed:", error.message)

          if (!PREFLIGHT_ONLY) checkpoint(true)

          process.exitCode = 1

})
