import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";
import { legacyUserIdCookieName } from "@/lib/current-user";
import { NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();
    const normalizedEmail = (email || "").trim().toLowerCase();

    if (!normalizedEmail || !password) {
      return Response.json({ error: "Email and password are required" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: {
        id: true,
        name: true,
        email: true,
        password: true,
        role: true,
      },
    });

    if (!user || !user.password) {
      return Response.json({ error: "Invalid credentials" }, { status: 401 });
    }

    // In production, use bcrypt.compare
    if (user.password !== password) {
      return Response.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const response = NextResponse.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
    response.cookies.set(legacyUserIdCookieName, user.id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });
    return response;
  } catch (error: unknown) {
    console.error("Login error:", error);
    return Response.json({ error: "Login failed" }, { status: 500 });
  }
}
