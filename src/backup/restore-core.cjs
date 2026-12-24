'use strict'
// Shared by the restore API and scripts/restore-school.cjs. Works on a raw better-sqlite3 handle.
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')

class RestoreError extends Error {
  constructor(message) { super(message); this.name = 'RestoreError' }
}

const q = (name) => `"${String(name).replace(/"/g, '""')}"`
const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex')

function columnsOf(db, table) {
  return db.prepare(`PRAGMA table_info(${q(table)})`).all().map((c) => c.name)
}

function exportIdentity(db, schoolId) {
  const id = Number(schoolId)
  const rows = (sql) => db.prepare(sql).all(id)
  const school = rows('SELECT * FROM schools WHERE id = ?')
  if (school.length !== 1) throw new RestoreError('School record is missing from the central database')
  return {
    version: 1,
    schoolId: id,
    tables: {
      schools: school,
      school_feature_flags: rows('SELECT * FROM school_feature_flags WHERE school_id = ?'),
      user: rows('SELECT * FROM "user" WHERE school_id = ?'),
      account: rows('SELECT a.* FROM account a JOIN "user" u ON u.id = a.user_id WHERE u.school_id = ?'),
      twoFactor: rows('SELECT t.* FROM "twoFactor" t JOIN "user" u ON u.id = t.user_id WHERE u.school_id = ?'),
    },
  }
}

/** Rejects anything that would write outside the target school. */
function validateIdentity(identity, schoolId) {
  const id = Number(schoolId)
  const fail = () => { throw new RestoreError('Backup account data is invalid or belongs to another school') }
  if (!identity || identity.version !== 1 || identity.schoolId !== id || !identity.tables) fail()
  const t = identity.tables
  for (const name of ['schools', 'school_feature_flags', 'user', 'account', 'twoFactor']) {
    if (!Array.isArray(t[name])) fail()
  }
  if (t.schools.length !== 1 || t.schools[0].id !== id) fail()
  if (t.school_feature_flags.some((r) => r.school_id !== id)) fail()
  if (t.user.some((r) => r.school_id !== id || typeof r.id !== 'string')) fail()
  const users = new Set(t.user.map((r) => r.id))
  if (t.account.some((r) => !users.has(r.user_id))) fail()
  if (t.twoFactor.some((r) => !users.has(r.user_id))) fail()
}

function signBackup(secret, schoolId, databaseSha256, identitySha256) {
  return crypto.createHmac('sha256', `backup-v2:${secret}`)
    .update(`${schoolId}\n${databaseSha256}\n${identitySha256}`).digest('hex')
}

function upsert(db, table, key, row) {
  const columns = columnsOf(db, table).filter((c) => Object.prototype.hasOwnProperty.call(row, c))
  const values = columns.filter((c) => c !== key)
  const updated = db.prepare(`UPDATE ${q(table)} SET ${values.map((c) => `${q(c)} = ?`).join(', ')} WHERE ${q(key)} = ?`)
    .run(...values.map((c) => row[c]), row[key])
  if (Number(updated.changes) === 0) {
    db.prepare(`INSERT INTO ${q(table)} (${columns.map(q).join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`)
      .run(...columns.map((c) => row[c]))
  }
}

/**
 * Restores one school's accounts in a single transaction. The signed-in actor keeps
 * their current password and role. Accounts created after the backup are disabled,
 * never deleted.
 */
function applyIdentity(db, identity, { schoolId, actorUserId = null, disableTwoFactor = false }) {
  validateIdentity(identity, schoolId)
  const id = Number(schoolId)
  const t = identity.tables
  const run = db.transaction(() => {
    upsert(db, 'schools', 'id', t.schools[0])
    for (const row of t.school_feature_flags) upsert(db, 'school_feature_flags', 'school_id', row)

    for (const row of t.user) {
      if (row.id === actorUserId) continue
      const sameId = db.prepare('SELECT school_id FROM "user" WHERE id = ?').get(row.id)
      if (sameId && sameId.school_id !== id) throw new RestoreError('A backup account id is used by another school')
      const sameEmail = db.prepare('SELECT id, school_id FROM "user" WHERE email = ? AND id <> ?').get(row.email, row.id)
      if (sameEmail) {
        if (sameEmail.school_id !== id || sameEmail.id === actorUserId) {
          throw new RestoreError(`Email ${row.email} is already used by another account`)
        }
        db.prepare('UPDATE "user" SET email = ? WHERE id = ?').run(`retired+${sameEmail.id}@restore.invalid`, sameEmail.id)
      }
      upsert(db, 'user', 'id', row)
      db.prepare('DELETE FROM account WHERE user_id = ?').run(row.id)
      db.prepare('DELETE FROM "twoFactor" WHERE user_id = ?').run(row.id)
    }
    for (const row of t.account) if (row.user_id !== actorUserId) upsert(db, 'account', 'id', row)
    for (const row of t.twoFactor) {
      if (row.user_id !== actorUserId && !disableTwoFactor) upsert(db, 'twoFactor', 'id', row)
    }

    const known = new Set(t.user.map((r) => r.id))
    let disabled = 0
    for (const current of db.prepare('SELECT id FROM "user" WHERE school_id = ?').all(id)) {
      if (current.id === actorUserId) continue
      if (!known.has(current.id)) {
        db.prepare('UPDATE "user" SET banned = 1, ban_reason = ? WHERE id = ?')
          .run('Created after the restored backup', current.id)
        disabled += 1
      }
      if (disableTwoFactor) db.prepare('UPDATE "user" SET two_factor_enabled = 0 WHERE id = ?').run(current.id)
      db.prepare('DELETE FROM session WHERE user_id = ?').run(current.id)
    }
    return { restoredAccounts: t.user.length, disabledAccounts: disabled }
  })
  return run()
}

/** Swaps the database file, keeping the previous files (including WAL) in keepDirectory. */
function replaceDatabaseFile({ source, target, keepDirectory }) {
  fs.mkdirSync(keepDirectory, { recursive: true })
  fs.mkdirSync(path.dirname(target), { recursive: true })
  const suffixes = ['', '-wal', '-shm']
  const existed = suffixes.filter((s) => fs.existsSync(target + s))
  for (const s of existed) fs.copyFileSync(target + s, path.join(keepDirectory, path.basename(target) + s))
  const staged = `${target}.restoring`
  const rollback = () => {
    for (const s of suffixes) fs.rmSync(target + s, { force: true })
    for (const s of existed) fs.copyFileSync(path.join(keepDirectory, path.basename(target) + s), target + s)
  }
  try {
    fs.copyFileSync(source, staged)
    for (const s of ['-wal', '-shm']) fs.rmSync(target + s, { force: true })
    fs.renameSync(staged, target)
  } catch (error) {
    fs.rmSync(staged, { force: true })
    rollback()
    throw error
  }
  return rollback
}

/** Copy-based swap: renaming directories is unreliable on Windows. */
function replaceDirectory({ source, target, keepDirectory }) {
  const existed = fs.existsSync(target)
  if (existed) fs.cpSync(target, keepDirectory, { recursive: true })
  const rollback = () => {
    fs.rmSync(target, { recursive: true, force: true })
    if (existed) fs.cpSync(keepDirectory, target, { recursive: true })
  }
  try {
    fs.rmSync(target, { recursive: true, force: true })
    fs.cpSync(source, target, { recursive: true })
  } catch (error) {
    rollback()
    throw error
  }
  return rollback
}

function latestMigrationTime(migrationsFolder) {
  const journal = JSON.parse(fs.readFileSync(path.join(migrationsFolder, 'meta', '_journal.json'), 'utf8'))
  return Math.max(...journal.entries.map((entry) => entry.when))
}

// Must stay identical to sha256Directory() in file-integrity.ts.
function hashDirectory(directory) {
  const files = []
  const walk = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const absolute = path.join(current, entry.name)
      if (entry.isSymbolicLink()) throw new RestoreError('Symbolic links are not allowed in backups')
      if (entry.isDirectory()) walk(absolute)
      else if (entry.isFile()) files.push(absolute)
    }
  }
  walk(directory)
  files.sort((a, b) => path.relative(directory, a).localeCompare(path.relative(directory, b)))
  const hash = crypto.createHash('sha256')
  for (const file of files) {
    hash.update(path.relative(directory, file).split(path.sep).join('/'))
    hash.update('\0')
    hash.update(sha256(fs.readFileSync(file)))
    hash.update('\n')
  }
  return hash.digest('hex')
}

module.exports = {
  RestoreError, sha256, exportIdentity, validateIdentity, signBackup, applyIdentity,
  replaceDatabaseFile, replaceDirectory, latestMigrationTime, hashDirectory,
}
