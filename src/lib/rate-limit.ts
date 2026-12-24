/**
 * Minimal in-memory fixed-window rate limiter for public endpoints.
 * Suitable for TASEETY's single-process server; state resets when the service restarts.
 */
type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()

export function checkRateLimit(
    key: string,
    limit: number,
    windowMs: number,
): { allowed: boolean; retryAfterSeconds: number } {
    const now = Date.now()

    if (buckets.size > 5000) {
        for (const [bucketKey, bucket] of buckets) {
            if (bucket.resetAt <= now) buckets.delete(bucketKey)
        }
    }

    const current = buckets.get(key)

    if (!current || current.resetAt <= now) {
        buckets.set(key, { count: 1, resetAt: now + windowMs })
        return { allowed: true, retryAfterSeconds: 0 }
    }

    current.count += 1

    if (current.count > limit) {
        return {
            allowed: false,
            retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
        }
    }

    return { allowed: true, retryAfterSeconds: 0 }
}

/** Best-effort client key. Without a reverse proxy there is no client IP, so the bucket is shared. */
export function clientKey(request: Request): string {
    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    return forwarded || "shared"
}
