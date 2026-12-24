import crypto from "node:crypto"
import fs from "node:fs/promises"
import path from "node:path"
import Database from "better-sqlite3"
import { beginSchoolDBMaintenance, endSchoolDBMaintenance } from "@/db"
import { centralDb } from "@/db/central"
import { getSchoolDatabasePath } from "@/db/database-path"
import { runSchoolMigrations } from "@/db/runtime-migrations"
import { createEmergencySchoolBackup } from "./manager"
import { ensureBackupDirectory, getSchoolUploadsDirectory } from "./registry"
import { verifySchoolBackup } from "./verifier"
import {
  RestoreError,
  applyIdentity,
  latestMigrationTime,
  replaceDatabaseFile,
  replaceDirectory,
  signBackup,
  type Identity,
} from "./restore-core.cjs"

export { RestoreError }

export async function restoreSchoolBackup({
  backupDirectory,
  schoolId,
  actorUserId,
}: {
  backupDirectory: string
  schoolId: string
  actorUserId: string
}) {
  const verification = await verifySchoolBackup(backupDirectory, schoolId)
  if (!verification.valid || !verification.manifest) {
    throw new RestoreError(verification.error ?? "Backup verification failed")
  }
  const manifest = verification.manifest

  const newest = latestMigrationTime(path.resolve(process.cwd(), "drizzle/school"))
  if ((manifest.database.migration?.createdAt ?? 0) > newest) {
    throw new RestoreError("This backup was created by a newer version. Update the application first.")
  }

  let identity: Identity | null = null
  if (manifest.contents.identity) {
    const secret = process.env.BETTER_AUTH_SECRET
    const expected = secret
      ? signBackup(secret, schoolId, manifest.integrity.databaseSha256, manifest.integrity.identitySha256!)
      : null
    if (!expected || manifest.integrity.identityHmac !== expected) {
      throw new RestoreError(
        "This backup was not signed by this installation. Ask the server administrator to run scripts/restore-school.cjs.",
      )
    }
    identity = JSON.parse(await fs.readFile(path.join(backupDirectory, "identity.json"), "utf8")) as Identity
  }

  const keep = path.join(ensureBackupDirectory(schoolId), "pre-restore", `raw-${Date.now()}-${crypto.randomUUID()}`)
  const rollbacks: Array<() => void> = []

  beginSchoolDBMaintenance(schoolId)
  try {
    // Best effort: a corrupt current database must not block its own recovery.
    // The raw files are preserved by replaceDatabaseFile in every case.
    await createEmergencySchoolBackup({ schoolId }).catch((error) => {
      console.warn("Pre-restore backup failed; raw files will be kept instead", error)
    })

    const target = getSchoolDatabasePath(schoolId)
    rollbacks.push(replaceDatabaseFile({
      source: path.join(backupDirectory, "database", "school.db"),
      target,
      keepDirectory: path.join(keep, "database"),
    }))
    if (manifest.contents.files) {
      rollbacks.push(replaceDirectory({
        source: path.join(backupDirectory, "files", "schools", schoolId),
        target: getSchoolUploadsDirectory(schoolId),
        keepDirectory: path.join(keep, "files"),
      }))
    }

    const sqlite = new Database(target, { fileMustExist: true })
    try {
      runSchoolMigrations(sqlite)
      if (sqlite.prepare("PRAGMA integrity_check").pluck().get() !== "ok") {
        throw new RestoreError("Restored database failed its integrity check")
      }
    } finally {
      sqlite.close()
    }

    // Last step: it is one transaction, so a failure leaves accounts untouched.
    const accounts = identity ? applyIdentity(centralDb.$client, identity, { schoolId, actorUserId }) : null

    try {
      centralDb.$client
        .prepare("INSERT INTO account_audit_log (id, school_id, actor_user_id, action) VALUES (?, ?, ?, ?)")
        .run(crypto.randomUUID(), Number(schoolId), actorUserId, "backup_restored")
    } catch (error) {
      console.error("Restore succeeded but the audit entry failed", error)
    }

    return { identityRestored: Boolean(identity), accounts }
  } catch (error) {
    for (const rollback of rollbacks.reverse()) {
      try {
        rollback()
      } catch (rollbackError) {
        console.error(`Rollback failed. Previous files are in ${keep}`, rollbackError)
      }
    }
    throw error
  } finally {
    endSchoolDBMaintenance(schoolId)
  }
}
