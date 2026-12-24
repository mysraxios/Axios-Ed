import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { eq, gt, ne } from "drizzle-orm";

import { getRequestSession } from "@/auth/session";
import { centralDb } from "@/db/central";
import { session as authSession, user } from "@/db/centeral-schema";
import {
  getAdvertisedServerUrl,
  getLanAddresses,
  getRuntimePort,
  isLocalManagementOrigin,
  isServerConfigurationComplete,
  getSelectedAdvertisedIPv4,
  isLocalManagementRequest,
  saveAdvertisedIPv4,
} from "@/lib/server-management";
import { refreshTaseetyServerDiscovery } from "@/lib/server-discovery";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ActivityEvent = {
  id: string;
  type: string;
  description: string;
  subject: string | null;
  createdAt: string;
};

declare global {
  var __taseetyServerManagementActivity: ActivityEvent[] | undefined;
}

type Access = {
  response?: NextResponse;
  current?: NonNullable<Awaited<ReturnType<typeof getRequestSession>>>;
  isPrincipal: boolean;
};

function recordActivity(type: string, description: string, subject: string | null = null) {
  const events = (globalThis.__taseetyServerManagementActivity ??= []);
  events.unshift({
    id: randomUUID(),
    type,
    description,
    subject,
    createdAt: new Date().toISOString(),
  });
  events.length = Math.min(events.length, 100);
}

async function authorize(request: Request, requirePrincipal: boolean): Promise<Access> {
  if (!isLocalManagementRequest(request.headers)) {
    return {
      response: NextResponse.json(
        { error: "Server Management is available only on the computer hosting TASEETY." },
        { status: 403 },
      ),
      isPrincipal: false,
    };
  }

  const current = await getRequestSession(request.headers);
  if (!current?.user) {
    if (requirePrincipal) {
      return {
        response: NextResponse.json(
          { error: "Sign in with the school principal account to manage sessions and account permissions." },
          { status: 401 },
        ),
        isPrincipal: false,
      };
    }
    return { isPrincipal: false };
  }

  const [account] = await centralDb
    .select({ schoolRole: user.schoolRole })
    .from(user)
    .where(eq(user.id, current.user.id))
    .limit(1);
  const isPrincipal = account?.schoolRole === "principal";

  if (requirePrincipal && !isPrincipal) {
    return {
      response: NextResponse.json(
        { error: "Only a school principal can manage sessions and account permissions." },
        { status: 403 },
      ),
      isPrincipal: false,
    };
  }

  return { current, isPrincipal };
}

function describeDevice(userAgent: string | null) {
  if (!userAgent) return "Unknown device";
  const browser = /Edg\//.test(userAgent)
    ? "Microsoft Edge"
    : /Firefox\//.test(userAgent)
      ? "Firefox"
      : /Chrome\//.test(userAgent)
        ? "Chrome"
        : /Safari\//.test(userAgent)
          ? "Safari"
          : "Browser";
  const device = /Android/i.test(userAgent)
    ? "Android device"
    : /iPhone|iPad/i.test(userAgent)
      ? "Apple mobile device"
      : /Windows/i.test(userAgent)
        ? "Windows computer"
        : /Macintosh/i.test(userAgent)
          ? "Mac computer"
          : /Linux/i.test(userAgent)
            ? "Linux computer"
            : "Device";
  return `${device} · ${browser}`;
}

export async function GET(request: Request) {
  try {
    const access = await authorize(request, false);
    if (access.response) return access.response;

    const addresses = getLanAddresses();
    const selectedAddress = getSelectedAdvertisedIPv4() ?? addresses[0]?.address ?? null;
    const selectedAdapter = addresses.find((item) => item.address === selectedAddress)?.adapter ?? null;
    const configuredPort = getRuntimePort();
    const devices = access.isPrincipal
      ? await centralDb
          .select({
            sessionId: authSession.id,
            userId: user.id,
            name: user.name,
            email: user.email,
            role: user.schoolRole,
            banned: user.banned,
            banExpires: user.banExpires,
            ipAddress: authSession.ipAddress,
            userAgent: authSession.userAgent,
            createdAt: authSession.createdAt,
            expiresAt: authSession.expiresAt,
          })
          .from(authSession)
          .innerJoin(user, eq(authSession.userId, user.id))
          .where(gt(authSession.expiresAt, new Date()))
          .orderBy(authSession.createdAt)
      : [];
    const accounts = access.isPrincipal
      ? await centralDb
          .select({
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.schoolRole,
            banned: user.banned,
            banExpires: user.banExpires,
          })
          .from(user)
          .orderBy(user.name)
      : [];
    const activeSessionEvents: ActivityEvent[] = devices.map((device) => ({
      id: `session-${device.sessionId}`,
      type: "session-started",
      description: "An account signed in.",
      subject: device.name,
      createdAt: device.createdAt.toISOString(),
    }));
    const activity = access.isPrincipal
      ? [
          ...(globalThis.__taseetyServerManagementActivity ?? []),
          ...activeSessionEvents,
        ]
          .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
          .slice(0, 100)
      : [];

    return NextResponse.json(
      {
        server: {
          status: "running",
          name: process.env.TASEETY_SERVER_NAME || "TASEETY Server",
          port: configuredPort,
          localUrl: `http://localhost:${configuredPort}`,
          publicUrl: getAdvertisedServerUrl(selectedAddress),
          setupCompleted: isServerConfigurationComplete(),
          advertisedAddress: selectedAddress,
          advertisedAdapter: selectedAdapter,
          addresses,
        },
        devices: devices.map((device) => ({
          ...device,
          banned: Boolean(device.banned) && (!device.banExpires || device.banExpires.getTime() > Date.now()),
          description: describeDevice(device.userAgent),
        })),
        accounts: accounts.map((account) => ({
          id: account.id,
          name: account.name,
          email: account.email,
          role: account.role,
          banned: Boolean(account.banned) && (!account.banExpires || account.banExpires.getTime() > Date.now()),
        })),
        deviceManagementRequiresPrincipal: !access.isPrincipal,
        activity,
        activityRetention: "Activity is held in memory for this server process and is not retained after restart.",
        checkedAt: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[server-management] Overview failed:", error);
    return NextResponse.json(
      { error: "TASEETY could not load server information. Refresh and try again." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    if (!isLocalManagementOrigin(request.headers.get("origin"))) {
      return NextResponse.json(
        { error: "Server settings can only be changed from the host computer's local application." },
        { status: 403 },
      );
    }

    const body = (await request.json()) as {
      action?: string;
      sessionId?: string;
      userId?: string;
      address?: string;
    };

    // SECURITY SA-09: the unauthenticated host-only path exists only for first-run setup.
    // Once configuration is complete, even address changes require the principal.
    const access = await authorize(
      request,
      body.action !== "set-advertised-address" || isServerConfigurationComplete(),
    );
    if (access.response) return access.response;

    if (
      body.action === "set-advertised-address" ||
      body.action === "complete-server-setup"
    ) {
      if (!body.address) {
        return NextResponse.json({ error: "Choose a network address first." }, { status: 400 });
      }
      saveAdvertisedIPv4(body.address);
      await refreshTaseetyServerDiscovery();
      recordActivity("network-address-changed", "TASEETY's advertised network address was changed.", body.address);
      const publicUrl = getAdvertisedServerUrl(body.address);
      return NextResponse.json({
        message:
          body.action === "complete-server-setup"
            ? `Initial server configuration was saved. Staff can open ${publicUrl ?? body.address}.`
            : `TASEETY now advertises ${body.address}. The computer's actual network configuration was not changed.`,
        setupCompleted: true,
        publicUrl,
      });
    }

    const currentSessionId = access.current!.session.id;

    if (body.action === "disconnect-session") {
      if (!body.sessionId || body.sessionId === currentSessionId) {
        return NextResponse.json(
          { error: "You cannot disconnect the session currently managing TASEETY." },
          { status: 400 },
        );
      }
      const [target] = await centralDb
        .select({ id: authSession.id, name: user.name })
        .from(authSession)
        .innerJoin(user, eq(authSession.userId, user.id))
        .where(eq(authSession.id, body.sessionId))
        .limit(1);
      if (!target) {
        return NextResponse.json({ error: "This session is no longer active. Refresh the list." }, { status: 404 });
      }
      await centralDb.delete(authSession).where(eq(authSession.id, body.sessionId));
      recordActivity("session-disconnected", "A user session was disconnected by the principal.", target.name);
      return NextResponse.json({
        message: "The selected authentication session was ended. The server remains running; the user can sign in again if allowed.",
      });
    }

    if (body.action === "disconnect-all") {
      const result = await centralDb
        .delete(authSession)
        .where(ne(authSession.id, currentSessionId))
        .returning({ id: authSession.id });
      recordActivity("disconnect-all", `${result.length} other authentication session(s) were ended.`);
      return NextResponse.json({
        message: `Ended ${result.length} other authentication session${result.length === 1 ? "" : "s"}. TASEETY and its Windows service remain running.`,
        disconnectedCount: result.length,
      });
    }

    if (body.action === "block-account" || body.action === "allow-account") {
      if (!body.userId || body.userId === access.current!.user.id) {
        return NextResponse.json(
          { error: "You cannot change access for the account currently managing TASEETY." },
          { status: 400 },
        );
      }
      const [target] = await centralDb
        .select({ id: user.id, name: user.name })
        .from(user)
        .where(eq(user.id, body.userId))
        .limit(1);
      if (!target) return NextResponse.json({ error: "The account could not be found." }, { status: 404 });

      const blocked = body.action === "block-account";
      await centralDb
        .update(user)
        .set({
          banned: blocked,
          banReason: blocked ? "Access blocked by the school principal in Server Management." : null,
        })
        .where(eq(user.id, body.userId));
      if (blocked) await centralDb.delete(authSession).where(eq(authSession.userId, body.userId));

      recordActivity(
        blocked ? "account-blocked" : "account-unblocked",
        `A school account was ${blocked ? "blocked" : "allowed"} by the principal.`,
        target.name,
      );
      return NextResponse.json({
        message: blocked
          ? "The account was blocked and its active authentication sessions were ended."
          : "The account is allowed to sign in again.",
      });
    }

    if (body.action === "block-device" || body.action === "allow-device") {
      return NextResponse.json(
        { error: "Durable device permissions are not supported because TASEETY has no reliable device identifier. No change was made." },
        { status: 501 },
      );
    }

    return NextResponse.json({ error: "That action is not supported." }, { status: 400 });
  } catch (error) {
    console.error("[server-management] Action failed:", error);
    recordActivity("operation-failed", "A server-management action failed. Check server logs for diagnostic details.");
    const message = error instanceof Error ? error.message : "The operation could not be completed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
