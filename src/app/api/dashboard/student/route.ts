import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    // TODO: Get actual user ID from session
    const user = await prisma.user.findFirst({
      where: { role: "STUDENT" },
    });

    if (!user) {
      return Response.json({
        stats: { solved: 0, attempted: 0, contests: 0, streak: 0 },
        submissions: [],
        contests: [],
        heatmap: {},
      });
    }

    const allSubmissions = await prisma.submission.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: { problem: { select: { title: true } } },
    });

    const solved = new Set(
      allSubmissions.filter((s) => s.status === "ACCEPTED").map((s) => s.problemId)
    ).size;

    const attempted = new Set(allSubmissions.map((s) => s.problemId)).size;

    const contestEnrollments = await prisma.contestEnrollment.findMany({
      where: { userId: user.id },
      include: {
        contest: { select: { id: true, title: true, startTime: true, endTime: true } },
      },
    });

    // Build heatmap (submissions per day for last 140 days)
    const heatmap: Record<string, number> = {};
    allSubmissions.forEach((s) => {
      const key = new Date(s.createdAt).toISOString().split("T")[0];
      heatmap[key] = (heatmap[key] || 0) + 1;
    });

    // Calculate streak
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split("T")[0];
      if (heatmap[key]) {
        streak++;
      } else if (i > 0) {
        break;
      }
    }

    return Response.json({
      stats: {
        solved,
        attempted,
        contests: contestEnrollments.length,
        streak,
      },
      submissions: allSubmissions.slice(0, 10),
      contests: contestEnrollments.map((e) => e.contest),
      heatmap,
    });
  } catch (error: any) {
    console.error("Student dashboard error:", error);
    return Response.json({
      stats: { solved: 0, attempted: 0, contests: 0, streak: 0 },
      submissions: [],
      contests: [],
      heatmap: {},
    });
  }
}
