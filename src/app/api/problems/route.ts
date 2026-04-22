import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const oj = searchParams.get("oj");

    const where = oj ? { externalOj: oj } : {};

    const problems = await prisma.problem.findMany({
      where,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        externalOj: true,
        externalUrl: true,
        difficulty: true,
        tags: true,
      },
    });

    return Response.json({ problems });
  } catch (error: any) {
    console.error("Problems fetch error:", error);
    return Response.json({ problems: [] });
  }
}
