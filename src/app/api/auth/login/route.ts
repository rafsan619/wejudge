import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return Response.json({ error: "Email and password are required" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !user.password) {
      return Response.json({ error: "Invalid credentials" }, { status: 401 });
    }

    // In production, use bcrypt.compare
    if (user.password !== password) {
      return Response.json({ error: "Invalid credentials" }, { status: 401 });
    }

    // Return user info (in production, set a proper session/JWT)
    return Response.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } catch (error: any) {
    console.error("Login error:", error);
    return Response.json({ error: "Login failed" }, { status: 500 });
  }
}
