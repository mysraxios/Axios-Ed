import Link from "next/link";

import { getStartupState } from "@/lib/startup-state";
import ServerManagementClient from "@/components/server-management/ServerManagementClient";

export default async function StartupPage() {
  const startup = await getStartupState();

  if (startup.phase === "configure-server") {
    return <ServerManagementClient initialSetup />;
  }

  if (startup.phase === "application") {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-8 text-slate-900 dark:bg-slate-950 dark:text-white">
        <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-9">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-700 dark:text-blue-300">TASEETY</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">Welcome back to TASEETY</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
            {startup.schoolName} is ready. Sign in to continue to your school.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href="/login" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600">
              Sign in
            </Link>
            <Link href="/server-management" className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">
              Server Settings
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (startup.phase === "welcome") {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-slate-950 px-4 py-8 text-white">
        <div className="w-full max-w-3xl rounded-3xl border border-slate-800 bg-slate-900/90 p-8 shadow-2xl shadow-blue-500/10">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-blue-400">TASEETY</p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight">Welcome to TASEETY</h1>
          <p className="mt-4 max-w-xl text-base text-slate-300">
            Set up your school and connect this computer to the correct TASEETY server before continuing to the dashboard.
          </p>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <Link href="/register" className="rounded-2xl border border-blue-500/60 bg-blue-600 px-5 py-4 text-left transition hover:bg-blue-500">
              <div className="text-lg font-semibold">Register a new school</div>
              <div className="mt-2 text-sm text-blue-100">Create your school and the first principal account.</div>
            </Link>

            <Link href="/login" className="rounded-2xl border border-slate-700 bg-slate-800 px-5 py-4 text-left transition hover:border-slate-500 hover:bg-slate-700">
              <div className="text-lg font-semibold">Connect to an existing school</div>
              <div className="mt-2 text-sm text-slate-300">Use your existing account to sign in and connect to the school server.</div>
            </Link>
          </div>
          <Link
            href="/server-management"
            className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
          >
            Server Settings
          </Link>

          <div className="mt-8 rounded-2xl border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-300">
            This screen appears before the normal login page so the school and server can be verified in the right order.
          </div>
        </div>
      </main>
    );
  }

}
