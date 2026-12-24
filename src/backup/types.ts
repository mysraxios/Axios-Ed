

export type BackupDatabaseProvider = "sqlite"


export type BackupManifest = {
  backupVersion: 1 | 2
  format: "school-management-backup"
  appVersion: string
  createdAt: string

  school: {
    id: string
    name: string
  }

  database: {
    provider: BackupDatabaseProvider

    migration: {
      hash: string
      createdAt: number
    } | null
  }

  contents: {
    database: true
    files: boolean
    identity?: boolean
  }

  integrity: {
    algorithm: "sha256"
    databaseSha256: string
    filesSha256?: string
    identitySha256?: string
    identityHmac?: string
  }
}


export type BackupResult = {
  id: string
  path: string
  manifest: BackupManifest
}

