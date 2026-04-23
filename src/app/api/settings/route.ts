import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { resolveCurrentUserId } from "@/lib/current-user";

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown error";
}

// GET /api/settings — fetch current user settings
export async function GET() {
  try {
    const userId = await resolveCurrentUserId();
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        cfHandle: true,
        cfCookies: true,
        cfSessionStatus: true,
        cfLastVerifiedAt: true,
        cfExpiresAt: true,
      },
    });

    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    return Response.json({
      user: {
        ...user,
        // Mask the cookie — only show if it's set
        cfCookies: user.cfCookies ? "••••••••(set)" : null,
        hasCfCookies: !!user.cfCookies,
      },
    });
  } catch (error: unknown) {
    return Response.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

// PUT /api/settings — update user settings
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { cfHandle, cfCookies } = body;

    const userId = await resolveCurrentUserId();
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const updateData: Prisma.UserUpdateInput = {};
    if (cfHandle !== undefined) updateData.cfHandle = cfHandle;
    if (cfCookies !== undefined) {
      updateData.cfCookies = cfCookies;
      if (cfCookies === null) {
        updateData.cfPassword = null;
        updateData.cfLogin = null;
        updateData.cfSessionStatus = "DISCONNECTED";
        updateData.cfLastVerifiedAt = null;
        updateData.cfExpiresAt = null;
      }
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
      select: {
        id: true,
        cfHandle: true,
        cfSessionStatus: true,
        cfLastVerifiedAt: true,
        cfExpiresAt: true,
      },
    });

    return Response.json({
      user: updated,
      message: cfCookies === null ? "Codeforces connection cleared." : "Settings updated.",
    });
  } catch (error: unknown) {
    return Response.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
