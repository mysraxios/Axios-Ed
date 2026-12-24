export class RestoreError extends Error {}
export type Identity = { version: 1; schoolId: number; tables: Record<string, Record<string, unknown>[]> }
export function sha256(value: string | Buffer): string
export function exportIdentity(db: unknown, schoolId: string | number): Identity
export function validateIdentity(identity: unknown, schoolId: string | number): void
export function signBackup(secret: string, schoolId: string, databaseSha256: string, identitySha256: string): string
export function applyIdentity(db: unknown, identity: Identity, options: { schoolId: string | number; actorUserId?: string | null; disableTwoFactor?: boolean }): { restoredAccounts: number; disabledAccounts: number }
export function replaceDatabaseFile(options: { source: string; target: string; keepDirectory: string }): () => void
export function replaceDirectory(options: { source: string; target: string; keepDirectory: string }): () => void
export function latestMigrationTime(migrationsFolder: string): number
export function hashDirectory(directory: string): string
