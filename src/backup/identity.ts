import fs from "node:fs/promises"
import path from "node:path"
import { centralDb } from "@/db/central"
import { exportIdentity, sha256, signBackup } from "./restore-core.cjs"

/** Writes identity.json next to the database snapshot and returns its manifest fields. */
export async function writeIdentity(packageDirectory: string, schoolId: string, databaseSha256: string) {
  const content = JSON.stringify(exportIdentity(centralDb.$client, schoolId))
  await fs.writeFile(path.join(packageDirectory, "identity.json"), content, { encoding: "utf8", mode: 0o600 })
  const identitySha256 = sha256(content)
  const secret = process.env.BETTER_AUTH_SECRET
  return {
    identitySha256,
    ...(secret ? { identityHmac: signBackup(secret, schoolId, databaseSha256, identitySha256) } : {}),
  }
}
