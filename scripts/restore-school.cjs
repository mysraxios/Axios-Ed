'use strict'
// Disaster recovery on a new or rebuilt server. STOP the TASEETY service first.
// node --env-file=<path-to-.env> scripts/restore-school.cjs --backup <folder or .smb> --yes [--disable-2fa]
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const Database = require('better-sqlite3')
const core = require('../src/backup/restore-core.cjs')

const arg = (name) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : undefined }
const fromEnv = (name, fallback) => path.resolve(process.env[name]?.trim() || path.join(process.cwd(), fallback))

function extract(archive) {
  const AdmZip = require('adm-zip')
  const target = fs.mkdtempSync(path.join(os.tmpdir(), 'school-restore-'))
  for (const entry of new AdmZip(archive).getEntries()) {
    if (entry.isDirectory) continue
    const out = path.resolve(target, entry.entryName.replaceAll('\\', '/'))
    if (!out.startsWith(target + path.sep)) throw new core.RestoreError('Unsafe path in archive')
    fs.mkdirSync(path.dirname(out), { recursive: true })
    fs.writeFileSync(out, entry.getData())
  }
  return target
}

function main() {
  const source = arg('--backup')
  if (!source || !process.argv.includes('--yes')) {
    console.error('Usage: restore-school.cjs --backup <folder|file.smb> --yes [--disable-2fa]\nStop the service first. This replaces the school database.')
    process.exit(2)
  }
  const directory = fs.statSync(source).isDirectory() ? path.resolve(source) : extract(source)
  const manifest = JSON.parse(fs.readFileSync(path.join(directory, 'manifest.json'), 'utf8'))
  const schoolId = String(manifest.school?.id)
  if (!/^[1-9]\d*$/.test(schoolId)) throw new core.RestoreError('Invalid school id in manifest')
  if (manifest.backupVersion !== 2 || !manifest.contents?.identity) {
    throw new core.RestoreError('This old backup has no user accounts and cannot rebuild a server.')
  }

  const database = path.join(directory, 'database', 'school.db')
  if (core.sha256(fs.readFileSync(database)) !== manifest.integrity.databaseSha256) {
    throw new core.RestoreError('Database checksum mismatch')
  }
  const content = fs.readFileSync(path.join(directory, 'identity.json'), 'utf8')
  if (core.sha256(content) !== manifest.integrity.identitySha256) throw new core.RestoreError('Account data checksum mismatch')
  const identity = JSON.parse(content)
  core.validateIdentity(identity, schoolId)
  const files = path.join(directory, 'files', 'schools', schoolId)
  if (manifest.contents.files && core.hashDirectory(files) !== manifest.integrity.filesSha256) {
    throw new core.RestoreError('Uploaded files checksum mismatch')
  }
  const newest = core.latestMigrationTime(path.resolve(__dirname, '..', 'drizzle', 'school'))
  if ((manifest.database.migration?.createdAt ?? 0) > newest) {
    throw new core.RestoreError('Backup is newer than this application. Update first.')
  }

  const centralPath = fromEnv('CENTRAL_DATABASE_PATH', 'central.db')
  if (!fs.existsSync(centralPath)) throw new core.RestoreError(`Central database not found: ${centralPath}. Start the service once, stop it, then retry.`)
  const databases = fromEnv('SCHOOL_DATABASE_DIR', 'databases')
  const uploads = fromEnv('SCHOOL_UPLOADS_DIR', path.join('public', 'uploads'))
  const keep = path.join(fromEnv('BACKUP_DIRECTORY', 'backups'), 'schools', schoolId, 'pre-restore', `cli-${Date.now()}`)

  const central = new Database(centralPath, { fileMustExist: true })
  central.pragma('foreign_keys = ON')
  const rollbacks = []
  try {
    rollbacks.push(core.replaceDatabaseFile({ source: database, target: path.join(databases, `school_${schoolId}.db`), keepDirectory: path.join(keep, 'database') }))
    if (manifest.contents.files) {
      rollbacks.push(core.replaceDirectory({ source: files, target: path.join(uploads, 'schools', schoolId), keepDirectory: path.join(keep, 'files') }))
    }
    const result = core.applyIdentity(central, identity, { schoolId, disableTwoFactor: process.argv.includes('--disable-2fa') })
    console.log(`Restored school ${schoolId}: ${result.restoredAccounts} accounts. Previous files: ${keep}`)
    console.log('Start the service. Database migrations run automatically on first use.')
  } catch (error) {
    for (const rollback of rollbacks.reverse()) rollback()
    throw error
  } finally {
    central.close()
  }
}

try { main() } catch (error) { console.error(`Restore failed: ${error.message}`); process.exit(1) }
