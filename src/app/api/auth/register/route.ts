import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";
import { legacyUserIdCookieName } from "@/lib/current-user";
import { NextResponse } from "next/server";

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Registration failed";
}

export async function POST(request: NextRequest) {
  try {
    const { name, email, password, role } = await request.json();

    const normalizedEmail = (email || "").trim().toLowerCase();
    const normalizedName = (name || "").trim();
    const normalizedRole = role === "INSTRUCTOR" ? "INSTRUCTOR" : "STUDENT";

    if (!normalizedEmail || !password) {
      return Response.json({ error: "Email and password are required" }, { status: 400 });
    }
    if (password.length < 6) {
      return Response.json({ error: "Password must be at least 6 characters" }, { status: 400 });
    }

    // Check if user exists
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });
    if (existing) {
      return Response.json({ error: "User already exists" }, { status: 409 });
    }

    // In production, hash the password with bcrypt
    const user = await prisma.user.create({
      data: {
        name: normalizedName || normalizedEmail.split("@")[0],
        email: normalizedEmail,
        password, // TODO: hash with bcrypt
        role: normalizedRole,
      },
      select: { id: true, name: true, email: true, role: true },
    });

    const response = NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
    response.cookies.set(legacyUserIdCookieName, user.id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return response;
  } catch (error: unknown) {
    console.error("Register error:", error);
    return Response.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}
