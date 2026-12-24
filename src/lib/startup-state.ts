import { centralDb } from "@/db/central";
import { schools } from "@/db/centeral-schema";
import {
  hasLegacyServerConfiguration,
  isServerConfigurationComplete,
  markServerConfigurationComplete,
} from "@/lib/server-management";

export type StartupPhase = "configure-server" | "welcome" | "application";

export type StartupState = {
  phase: StartupPhase;
  serverConfigurationComplete: boolean;
  schoolId: number | null;
  schoolName: string | null;
};

export async function getStartupState(): Promise<StartupState> {
  const [school] = await centralDb
    .select({ id: schools.id, name: schools.name })
    .from(schools)
    .limit(1);

  let configurationComplete = isServerConfigurationComplete();
  if (!configurationComplete && school && hasLegacyServerConfiguration()) {
    markServerConfigurationComplete();
    configurationComplete = true;
  }

  if (!configurationComplete) {
    return {
      phase: "configure-server",
      serverConfigurationComplete: false,
      schoolId: school?.id ?? null,
      schoolName: school?.name ?? null,
    };
  }

  if (!school) {
    return {
      phase: "welcome",
      serverConfigurationComplete: true,
      schoolId: null,
      schoolName: null,
    };
  }

  return {
    phase: "application",
    serverConfigurationComplete: true,
    schoolId: school.id,
    schoolName: school.name,
  };
}

export async function requireStartupReady(): Promise<void> {
  if (!isServerConfigurationComplete()) {
    throw new Error("STARTUP_REQUIRED");
  }
}
