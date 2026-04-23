import { prisma } from "@/lib/prisma";
import {
  decryptSecret,
  encryptSecret,
  getEstimatedSessionExpiry,
  loginCodeforcesAndGetCookieHeader,
  verifyCodeforcesCookieHeader,
} from "@/lib/codeforces";
import { resolveCurrentUserId } from "@/lib/current-user";

export const runtime = "nodejs";

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown error";
}

async function getCurrentUser(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      cfHandle: true,
      cfLogin: true,
      cfPassword: true,
      cfCookies: true,
      cfSessionStatus: true,
    },
  });
}

// POST /api/codeforces/refresh
// Verifies current session, then auto re-logins with encrypted credentials if expired.
export async function POST() {
  try {
    const userId = await resolveCurrentUserId();
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await getCurrentUser(userId);
    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const now = new Date();
    const cookieHeader = decryptSecret(user.cfCookies);
    if (cookieHeader) {
      const valid = await verifyCodeforcesCookieHeader(cookieHeader);
      if (valid) {
        const expiresAt = getEstimatedSessionExpiry();
        await prisma.user.update({
          where: { id: user.id },
          data: {
            cfSessionStatus: "CONNECTED",
            cfLastVerifiedAt: now,
            cfExpiresAt: expiresAt,
          },
        });

        return Response.json({
          ok: true,
          refreshed: false,
          message: "Codeforces session is still valid.",
          session: {
            status: "CONNECTED",
            lastVerifiedAt: now,
            expiresAt,
          },
        });
      }
    }

    const login = user.cfLogin;
    const password = decryptSecret(user.cfPassword);
    if (user.cfSessionStatus === "CONNECTED_API_ONLY" && user.cfHandle) {
      return Response.json({
        ok: true,
        refreshed: false,
        message:
          "Codeforces is linked in API-only mode. Session refresh is unavailable until Cloudflare challenge can be bypassed.",
        session: {
          status: "CONNECTED_API_ONLY",
          lastVerifiedAt: now,
          expiresAt: null,
        },
      });
    }

    if (!login || !password) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          cfSessionStatus: "EXPIRED",
          cfLastVerifiedAt: now,
          cfExpiresAt: null,
        },
      });
      return Response.json(
        { error: "Codeforces session expired and no saved credentials were found." },
        { status: 401 }
      );
    }

    const newCookieHeader = await loginCodeforcesAndGetCookieHeader(login, password);
    const expiresAt = getEstimatedSessionExpiry();
    await prisma.user.update({
      where: { id: user.id },
      data: {
        cfCookies: encryptSecret(newCookieHeader),
        cfSessionStatus: "CONNECTED",
        cfLastVerifiedAt: now,
        cfExpiresAt: expiresAt,
      },
    });

    return Response.json({
      ok: true,
      refreshed: true,
      message: "Codeforces session refreshed successfully.",
      session: {
        status: "CONNECTED",
        lastVerifiedAt: now,
        expiresAt,
      },
    });
  } catch (error: unknown) {
    const now = new Date();
    const userId = await resolveCurrentUserId();
    const user = userId ? await getCurrentUser(userId) : null;
    if (user) {
      await prisma.user.update({
        where: { id: user.id },
        data: {
          cfSessionStatus: "INVALID_CREDENTIALS",
          cfLastVerifiedAt: now,
          cfExpiresAt: null,
        },
      });
    }

    return Response.json(
      { error: getErrorMessage(error) || "Failed to refresh Codeforces session." },
      { status: 401 }
    );
  }
}
