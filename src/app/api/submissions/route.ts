import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const problemId = searchParams.get("problemId");
    const userId = searchParams.get("userId");

    const where: any = {};
    if (problemId) where.problemId = problemId;
    if (userId) where.userId = userId;

    const submissions = await prisma.submission.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        problem: { select: { title: true, externalOj: true } },
        user: { select: { name: true } },
      },
    });

    return Response.json({ submissions });
  } catch (error: any) {
    console.error("Submissions fetch error:", error);
    return Response.json({ submissions: [] });
  }
}
