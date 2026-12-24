'use strict'
// Runs the real backup manager, verifier, restore service and CLI end to end.
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const Module = require('node:module')
const { execFileSync } = require('node:child_process')
const ts = require('typescript')

// better-sqlite3 when installed; otherwise a shim over node:sqlite.
let Database
try { Database = require('better-sqlite3'); new Database(':memory:').close() } catch {
  const sqlite = require('node:sqlite')
  Database = class {
    constructor(file, options = {}) { this.raw = new sqlite.DatabaseSync(file, { readOnly: !!options.readonly }) }
    prepare(sql) {
      const statement = this.raw.prepare(sql)
      return {
        run: (...a) => statement.run(...a),
        get: (...a) => statement.get(...a),
        all: (...a) => statement.all(...a),
        pluck: () => ({ get: (...a) => Object.values(statement.get(...a) ?? {})[0] }),
      }
    }
    pragma(value) { this.raw.exec(`PRAGMA ${value}`) }
    exec(sql) { this.raw.exec(sql) }
    close() { this.raw.close() }
    backup(destination) { return sqlite.backup(this.raw, destination) }
    transaction(fn) {
      return (...a) => {
        this.raw.exec('BEGIN')
        try { const result = fn(...a); this.raw.exec('COMMIT'); return result } catch (error) { this.raw.exec('ROLLBACK'); throw error }
      }
    }
  }
}

const root = path.resolve(__dirname, '..')
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'restore-test-'))
Object.assign(process.env, {
  SCHOOL_DATABASE_DIR: path.join(work, 'databases'),
  SCHOOL_UPLOADS_DIR: path.join(work, 'uploads'),
  BACKUP_DIRECTORY: path.join(work, 'backups'),
  CENTRAL_DATABASE_PATH: path.join(work, 'central.db'),
  BETTER_AUTH_SECRET: 'test-secret',
})

function applyMigrations(db, folder) {
  for (const file of fs.readdirSync(folder).filter((f) => f.endsWith('.sql')).sort()) {
    for (const statement of fs.readFileSync(path.join(folder, file), 'utf8').split('--> statement-breakpoint')) {
      if (statement.trim()) db.exec(statement)
    }
  }
}

fs.mkdirSync(process.env.SCHOOL_DATABASE_DIR, { recursive: true })
const central = new Database(process.env.CENTRAL_DATABASE_PATH)
applyMigrations(central, path.join(root, 'drizzle', 'central'))
let migrationFails = false

const mocks = {
  'better-sqlite3': Database,
  '@/db/central': { centralDb: { $client: central } },
  '@/db': { beginSchoolDBMaintenance() {}, endSchoolDBMaintenance() {} },
  '@/db/runtime-migrations': {
    getSchoolMigrationMetadata: () => null,
    runSchoolMigrations: () => { if (migrationFails) throw new Error('simulated migration failure') },
  },
}
const originalLoad = Module._load
const originalResolve = Module._resolveFilename
Module._load = function (request, ...rest) {
  return Object.prototype.hasOwnProperty.call(mocks, request) ? mocks[request] : originalLoad.call(this, request, ...rest)
}
Module._resolveFilename = function (request, ...rest) {
  if (request.startsWith('@/')) request = path.join(root, 'src', request.slice(2))
  return originalResolve.call(this, request, ...rest)
}
require.extensions['.ts'] = (module, filename) => {
  module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText, filename)
}

const { createSchoolBackup } = require('../src/backup/manager.ts')
const { verifySchoolBackup } = require('../src/backup/verifier.ts')
const { restoreSchoolBackup } = require('../src/backup/restore-service.ts')
const core = require('../src/backup/restore-core.cjs')

const schoolDbPath = path.join(process.env.SCHOOL_DATABASE_DIR, 'school_1.db')
const logo = path.join(process.env.SCHOOL_UPLOADS_DIR, 'schools', '1', 'logo.txt')
const schoolQuery = (sql) => { const db = new Database(schoolDbPath); try { return db.prepare(sql).all() } finally { db.close() } }
const schoolExec = (sql) => { const db = new Database(schoolDbPath); try { db.exec(sql) } finally { db.close() } }
const userRow = (id) => central.prepare('SELECT * FROM "user" WHERE id = ?').get(id)
const password = (id) => central.prepare('SELECT password FROM account WHERE user_id = ?').get(id)?.password

function addUser(id, role, schoolId = 1) {
  central.prepare('INSERT INTO "user" (id, name, email, school_id, school_role, updated_at) VALUES (?, ?, ?, ?, ?, 0)')
    .run(id, id, `${id}@example.test`, schoolId, role)
  central.prepare('INSERT INTO account (id, account_id, provider_id, user_id, password, updated_at) VALUES (?, ?, ?, ?, ?, 0)')
    .run(`acc-${id}`, id, 'credential', id, `hash-${id}`)
}

central.exec("INSERT INTO schools (id, name, slug) VALUES (1, 'Test', 'test'), (2, 'Other', 'other')")
addUser('principal', 'principal')
addUser('teacher', 'teacher')
addUser('outsider', 'principal', 2)
schoolExec("CREATE TABLE notes (body TEXT); INSERT INTO notes VALUES ('before')")
fs.mkdirSync(path.dirname(logo), { recursive: true })
fs.writeFileSync(logo, 'original')

let backup
const change = () => {
  schoolExec("DELETE FROM notes; INSERT INTO notes VALUES ('after')")
  fs.writeFileSync(logo, 'changed')
  central.exec("UPDATE account SET password = 'new-' || user_id")
}

test('backup contains this school accounts only', async () => {
  backup = await createSchoolBackup({ schoolId: '1', schoolName: 'Test' })
  const identity = JSON.parse(fs.readFileSync(path.join(backup.path, 'identity.json'), 'utf8'))
  assert.deepEqual(identity.tables.user.map((u) => u.id).sort(), ['principal', 'teacher'])
  assert.equal((await verifySchoolBackup(backup.path, '1')).valid, true)
})

test('a failure during restore keeps the previous data and accounts', async () => {
  change()
  migrationFails = true
  await assert.rejects(restoreSchoolBackup({ backupDirectory: backup.path, schoolId: '1', actorUserId: 'principal' }), /simulated/)
  migrationFails = false
  assert.equal(schoolQuery('SELECT body FROM notes')[0].body, 'after')
  assert.equal(fs.readFileSync(logo, 'utf8'), 'changed')
  assert.equal(password('teacher'), 'new-teacher')
})

test('restore brings back data, files and accounts; keeps the actor; disables newer users', async () => {
  addUser('later', 'teacher')
  central.prepare('DELETE FROM "user" WHERE id = ?').run('teacher')
  const result = await restoreSchoolBackup({ backupDirectory: backup.path, schoolId: '1', actorUserId: 'principal' })
  assert.equal(result.identityRestored, true)
  assert.equal(schoolQuery('SELECT body FROM notes')[0].body, 'before')
  assert.equal(fs.readFileSync(logo, 'utf8'), 'original')
  assert.equal(password('teacher'), 'hash-teacher')
  assert.equal(password('principal'), 'new-principal')
  assert.equal(userRow('later').banned, 1)
  assert.equal(userRow('outsider').banned, 0)
})

test('a tampered or unsigned backup is refused', async () => {
  const copy = path.join(work, 'tampered')
  fs.cpSync(backup.path, copy, { recursive: true })
  const manifestPath = path.join(copy, 'manifest.json')
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  const identity = JSON.parse(fs.readFileSync(path.join(copy, 'identity.json'), 'utf8'))
  identity.tables.account[0].password = 'planted'
  const content = JSON.stringify(identity)
  fs.writeFileSync(path.join(copy, 'identity.json'), content)
  assert.equal((await verifySchoolBackup(copy, '1')).valid, false)
  manifest.integrity.identitySha256 = core.sha256(content)
  fs.writeFileSync(manifestPath, JSON.stringify(manifest))
  await assert.rejects(restoreSchoolBackup({ backupDirectory: copy, schoolId: '1', actorUserId: 'principal' }), /not signed/)
  assert.throws(() => core.validateIdentity(identity, '2'), /another school/)
})

test('command line recovery rebuilds a wiped server', () => {
  fs.rmSync(process.env.SCHOOL_DATABASE_DIR, { recursive: true })
  fs.rmSync(process.env.SCHOOL_UPLOADS_DIR, { recursive: true })
  const fresh = path.join(work, 'fresh.db')
  const db = new Database(fresh)
  applyMigrations(db, path.join(root, 'drizzle', 'central'))
  db.close()
  const preload = path.join(work, 'preload.cjs')
  fs.writeFileSync(preload, `const M=require('module');const load=M._load;const D=${shimSource()};M._load=function(r,...a){return r==='better-sqlite3'&&D?D:load.call(this,r,...a)}`)
  execFileSync(process.execPath, ['--require', preload, path.join(root, 'scripts', 'restore-school.cjs'), '--backup', backup.path, '--yes'],
    { env: { ...process.env, CENTRAL_DATABASE_PATH: fresh }, stdio: 'pipe' })
  const restored = new Database(fresh)
  assert.equal(restored.prepare('SELECT count(*) AS n FROM "user"').get().n, 2)
  assert.equal(restored.prepare("SELECT password FROM account WHERE user_id = 'principal'").get().password, 'hash-principal')
  restored.close()
  assert.equal(schoolQuery('SELECT body FROM notes')[0].body, 'before')
})

// The child process needs the same shim when better-sqlite3 is not installed.
function shimSource() {
  let installed = true
  try { new (originalLoad('better-sqlite3', module, false))(':memory:').close() } catch { installed = false }
  if (installed) return 'null'
  return `(()=>{const sqlite=require('node:sqlite');return ${Database.toString()}})()`
}
