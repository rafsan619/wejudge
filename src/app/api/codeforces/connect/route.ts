import { prisma } from "@/lib/prisma";
import {
  encryptSecret,
  getEstimatedSessionExpiry,
  loginCodeforcesAndGetCookieHeader,
  verifyCodeforcesHandleExists,
} from "@/lib/codeforces";
import { NextRequest } from "next/server";
import { resolveCurrentUserId } from "@/lib/current-user";

export const runtime = "nodejs";

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown error";
}

// POST /api/codeforces/connect
// Logs in to Codeforces via Playwright and stores encrypted cookie jar + encrypted credentials.
export async function POST(request: NextRequest) {
  try {
    const { handleOrEmail, password, cfHandle } = await request.json();

    const normalizedLogin = (handleOrEmail || "").trim();
    const normalizedPassword = (password || "").trim();
    const normalizedHandle = (cfHandle || normalizedLogin || "").trim();

    if (!normalizedLogin) {
      return Response.json({ error: "handleOrEmail is required" }, { status: 400 });
    }

    const userId = await resolveCurrentUserId();
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    if (normalizedPassword) {
      try {
        const cookieHeader = await loginCodeforcesAndGetCookieHeader(
          normalizedLogin,
          normalizedPassword
        );
        const now = new Date();
        const expiresAt = getEstimatedSessionExpiry();

        await prisma.user.update({
          where: { id: user.id },
          data: {
            cfHandle: normalizedHandle,
            cfLogin: normalizedLogin,
            cfPassword: encryptSecret(normalizedPassword),
            cfCookies: encryptSecret(cookieHeader),
            cfSessionStatus: "CONNECTED",
            cfLastVerifiedAt: now,
            cfExpiresAt: expiresAt,
          },
        });

        return Response.json({
          ok: true,
          message: "Codeforces connected successfully.",
          mode: "session",
          session: {
            status: "CONNECTED",
            lastVerifiedAt: now,
            expiresAt,
          },
        });
      } catch {
        // Fall through to API-only verification.
      }
    }

    const handleExists = await verifyCodeforcesHandleExists(normalizedHandle);
    if (!handleExists) {
      return Response.json(
        {
          error:
            "Could not establish Codeforces session and handle verification failed. Check handle/password.",
        },
        { status: 401 }
      );
    }

    const now = new Date();
    await prisma.user.update({
      where: { id: user.id },
      data: {
        cfHandle: normalizedHandle,
        cfLogin: normalizedLogin,
        cfPassword: normalizedPassword ? encryptSecret(normalizedPassword) : null,
        cfCookies: null,
        cfSessionStatus: "CONNECTED_API_ONLY",
        cfLastVerifiedAt: now,
        cfExpiresAt: null,
      },
    });

    return Response.json({
      ok: true,
      message:
        "Codeforces linked in API-only mode. Session login is currently blocked by Cloudflare on server-side requests.",
      mode: "api_only",
      session: {
        status: "CONNECTED_API_ONLY",
        lastVerifiedAt: now,
        expiresAt: null,
      },
    });
  } catch (error: unknown) {
    return Response.json({ error: getErrorMessage(error) || "Codeforces login failed" }, { status: 401 });
  }
}
