import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  // For MVP, return a mock user. In production, use NextAuth session
  return Response.json({
    user: {
      id: "demo-user",
      name: "Demo User",
      email: "student@demo.com",
      role: "STUDENT",
    },
  });
}
