import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { name, email, password, role } = await request.json();

    if (!email || !password) {
      return Response.json({ error: "Email and password are required" }, { status: 400 });
    }

    // Check if user exists
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return Response.json({ error: "User already exists" }, { status: 409 });
    }

    // In production, hash the password with bcrypt
    const user = await prisma.user.create({
      data: {
        name: name || email.split("@")[0],
        email,
        password, // TODO: hash with bcrypt
        role: role === "INSTRUCTOR" ? "INSTRUCTOR" : "STUDENT",
      },
    });

    return Response.json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error: any) {
    console.error("Register error:", error);
    return Response.json({ error: "Registration failed" }, { status: 500 });
  }
}
