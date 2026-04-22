import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const problem = await prisma.problem.findUnique({
      where: { id },
    });

    if (!problem) {
      return Response.json({ error: "Problem not found" }, { status: 404 });
    }

    return Response.json({ problem });
  } catch (error: any) {
    console.error("Problem fetch error:", error);
    return Response.json({ error: "Failed to fetch problem" }, { status: 500 });
  }
}
