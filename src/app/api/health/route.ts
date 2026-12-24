import { NextResponse } from "next/server"

import { centralDb } from "@/db/central"
import { schools } from "@/db/centeral-schema"

export const dynamic = "force-dynamic"

/**
 * Liveness + central database readiness for the installer and monitoring.
 * Public and intentionally minimal: it never returns names, counts or paths.
 */
export async function GET() {
    try {
        await centralDb.select({ id: schools.id }).from(schools).limit(1)
        return NextResponse.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } })
    } catch {
        return NextResponse.json({ status: "error" }, { status: 503, headers: { "Cache-Control": "no-store" } })
    }
}
