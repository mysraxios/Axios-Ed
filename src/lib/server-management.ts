import "server-only";

const fs = process.getBuiltinModule("node:fs") as typeof import("node:fs");
const os = process.getBuiltinModule("node:os") as typeof import("node:os");
const path = process.getBuiltinModule("node:path") as typeof import("node:path");
export type LanAddress = {
  address: string;
  adapter: string;
  isSelected: boolean;
};

type ServerSettings = {
  advertisedIPv4?: string;
  setupCompletedAt?: string;
};

function settingsPath() {
  const configured = process.env.CENTRAL_DATABASE_PATH?.trim();
  const databasePath = configured
    ? path.resolve(configured)
    : path.resolve(process.cwd(), "central.db");
  return path.join(path.dirname(databasePath), "server-settings.json");
}

function isPrivateIPv4(address: string) {
  const octets = address.split(".").map(Number);
  if (
    octets.length !== 4 ||
    !octets.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)
  )
    return false;
  return (
    octets[0] === 10 ||
    (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) ||
    (octets[0] === 192 && octets[1] === 168)
  );
}

export function getLanAddresses(): LanAddress[] {
  const selected = readSettings().advertisedIPv4;
  return Object.entries(os.networkInterfaces()).flatMap(([adapter, entries]) =>
    (entries ?? [])
      .filter(
        (entry) =>
          entry.family === "IPv4" &&
          !entry.internal &&
          isPrivateIPv4(entry.address),
      )
      .map((entry) => ({
        address: entry.address,
        adapter,
        isSelected: entry.address === selected,
      })),
  );
}

function readSettings(): ServerSettings {
  try {
    return JSON.parse(
      fs.readFileSync(settingsPath(), "utf8"),
    ) as ServerSettings;
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return {};
    }
    throw error;
  }
}

export function isServerConfigurationComplete(): boolean {
  const settings = readSettings();
  return Boolean(
    (typeof settings.setupCompletedAt === "string" &&
      settings.setupCompletedAt.length > 0) ||
      (typeof settings.advertisedIPv4 === "string" &&
        isPrivateIPv4(settings.advertisedIPv4)),
  );
}

export function hasLegacyServerConfiguration(): boolean {
  const configuredUrl =
    process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_BETTER_AUTH_URL;
  if (!configuredUrl) return false;

  try {
    const url = new URL(configuredUrl);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      url.hostname !== "localhost" &&
      url.hostname !== "127.0.0.1" &&
      url.hostname !== "::1"
    );
  } catch (error) {
    console.error("[server-management] Invalid configured application URL:", error);
    return false;
  }
}

export function markServerConfigurationComplete(): void {
  const file = settingsPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = `${file}.${process.pid}.tmp`;
  const existing = readSettings();
  fs.writeFileSync(
    temporary,
    JSON.stringify({
      ...existing,
      setupCompletedAt: existing.setupCompletedAt ?? new Date().toISOString(),
    }, null, 2),
    { encoding: "utf8", mode: 0o600 },
  );
  fs.renameSync(temporary, file);
}

export function getConfiguredAdvertisedIPv4(): string | null {
  const address = readSettings().advertisedIPv4;
  return typeof address === "string" && isPrivateIPv4(address)
    ? address
    : null;
}

export function getSelectedAdvertisedIPv4(): string | null {
  const addresses = getLanAddresses();
  const selected = getConfiguredAdvertisedIPv4();
  if (selected && addresses.some((item) => item.address === selected))
    return selected;
  return null;
}

export function getCurrentAdvertisedIPv4(): string | null {
  return getSelectedAdvertisedIPv4() ?? getLanAddresses()[0]?.address ?? null;
}

export function saveAdvertisedIPv4(address: string) {
  const available = getLanAddresses().some((item) => item.address === address);
  if (!available)
    throw new Error(
      "That network address is no longer available. Refresh the network list and try again.",
    );
  const file = settingsPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = `${file}.${process.pid}.tmp`;
  const existing = readSettings();
  fs.writeFileSync(
    temporary,
    JSON.stringify({
      ...existing,
      advertisedIPv4: address,
      setupCompletedAt: existing.setupCompletedAt ?? new Date().toISOString(),
    }, null, 2),
    { encoding: "utf8", mode: 0o600 },
  );
  fs.renameSync(temporary, file);
}

export function getRuntimePort(): number {
  const validPort = (value: string | undefined) => {
    if (!value || !/^\d+$/.test(value)) return null;
    const port = Number(value);
    return port >= 1 && port <= 65535 ? port : null;
  };

  for (let index = 0; index < process.argv.length; index += 1) {
    const argument = process.argv[index];
    const equalsValue = argument.match(/^--?port=(\d+)$/)?.[1];
    const nextValue =
      argument === "--port" || argument === "-p"
        ? process.argv[index + 1]
        : undefined;
    const argumentPort = validPort(equalsValue ?? nextValue);
    if (argumentPort) return argumentPort;
  }

  const environmentPort = validPort(process.env.PORT);
  if (environmentPort) return environmentPort;

  const configuredUrl =
    process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_BETTER_AUTH_URL;
  if (configuredUrl) {
    try {
      const urlPort = validPort(new URL(configuredUrl).port);
      if (urlPort) return urlPort;
    } catch (error) {
      console.error("[server-management] Invalid configured application URL:", error);
    }
  }

  return 3000;
}

export function getAdvertisedServerUrl(address?: string | null): string | null {
  const configuredUrl =
    process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_BETTER_AUTH_URL;
  const advertisedAddress =
    address ?? getConfiguredAdvertisedIPv4() ?? getCurrentAdvertisedIPv4();
  if (!advertisedAddress) return null;

  let url: URL;
  try {
    url = new URL(configuredUrl ?? "http://localhost");
  } catch (error) {
    console.error("[server-management] Invalid configured application URL:", error);
    return null;
  }

  url.hostname = advertisedAddress;
  url.port = String(getRuntimePort());
  url.pathname = "/";
  url.search = "";
  url.hash = "";
  return url.toString();
}

export function isLocalManagementRequest(requestHeaders: Headers) {
  const host = (requestHeaders.get("host") ?? "").trim().toLowerCase();
  const hostname = host.startsWith("[")
    ? host.slice(1, host.indexOf("]"))
    : host.split(":")[0];
  if (!isLoopbackHostname(hostname)) return false;

  const origin = requestHeaders.get("origin");
  if (origin && !isLocalManagementOrigin(origin)) return false;

  return requestHeaders.get("sec-fetch-site") !== "cross-site";
}

export function isLocalManagementOrigin(origin: string | null) {
  if (!origin) return false;

  try {
    const url = new URL(origin);
    return (
      (url.protocol === "http:" ||
        url.protocol === "https:" ||
        url.protocol === "tauri:") &&
      isLoopbackHostname(url.hostname.toLowerCase())
    );
  } catch {
    return false;
  }
}

function isLoopbackHostname(hostname: string) {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
}
