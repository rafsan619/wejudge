import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";

// GET /api/settings — fetch current user settings
export async function GET() {
  try {
    // TODO: Use actual session user
    const user = await prisma.user.findFirst({
      where: { email: "student@demo.com" },
      select: {
        id: true,
        name: true,
        email: true,
        cfHandle: true,
        cfCookies: true,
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
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

// PUT /api/settings — update user settings
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { cfHandle, cfCookies } = body;

    // TODO: Use actual session user
    const user = await prisma.user.findFirst({
      where: { email: "student@demo.com" },
    });

    if (!user) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }

    const updateData: any = {};
    if (cfHandle !== undefined) updateData.cfHandle = cfHandle;
    if (cfCookies !== undefined) updateData.cfCookies = cfCookies;

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
      select: { id: true, cfHandle: true },
    });

    // If cookies were provided, verify them by making a test request
    let verified = false;
    if (cfCookies) {
      try {
        const testRes = await fetch("https://codeforces.com/profile", {
          headers: {
            Cookie: `JSESSIONID=${cfCookies}`,
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
          },
          redirect: "manual",
        });
        // If we get a 200 (not redirected to login), cookies are valid
        verified = testRes.status === 200;
      } catch {
        verified = false;
      }
    }

    return Response.json({
      user: updated,
      verified,
      message: cfCookies
        ? verified
          ? "Codeforces cookies verified and saved!"
          : "Cookies saved but could not be verified (they may still work for scraping)."
        : "Settings updated.",
    });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
