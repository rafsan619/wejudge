import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const totalStudents = await prisma.user.count({ where: { role: "STUDENT" } });
    const totalContests = await prisma.contest.count();
    const totalSubmissions = await prisma.submission.count();
    const acceptedCount = await prisma.submission.count({ where: { status: "ACCEPTED" } });
    const acceptRate = totalSubmissions > 0 ? Math.round((acceptedCount / totalSubmissions) * 100) : 0;

    const contests = await prisma.contest.findMany({
      orderBy: { startTime: "desc" },
      take: 10,
      include: {
        _count: { select: { problems: true, enrollments: true } },
      },
    });

    const submissions = await prisma.submission.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        user: { select: { name: true } },
        problem: { select: { title: true } },
      },
    });

    return Response.json({
      stats: { totalStudents, totalContests, totalSubmissions, acceptRate },
      contests,
      submissions,
    });
  } catch (error: any) {
    console.error("Instructor dashboard error:", error);
    return Response.json({
      stats: { totalStudents: 0, totalContests: 0, totalSubmissions: 0, acceptRate: 0 },
      contests: [],
      submissions: [],
    });
  }
}
