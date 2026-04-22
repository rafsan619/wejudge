import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { title, description, startTime, endTime, isPrivate } = await request.json();

    if (!title || !startTime || !endTime) {
      return Response.json({ error: "Title, start time, and end time are required" }, { status: 400 });
    }

    // TODO: Get instructor ID from session
    let instructor = await prisma.user.findFirst({
      where: { role: "INSTRUCTOR" },
    });

    if (!instructor) {
      instructor = await prisma.user.create({
        data: {
          name: "Demo Instructor",
          email: "instructor@demo.com",
          password: "demo123",
          role: "INSTRUCTOR",
        },
      });
    }

    const contest = await prisma.contest.create({
      data: {
        title,
        description: description || null,
        instructorId: instructor.id,
        startTime: new Date(startTime),
        endTime: new Date(endTime),
        isPrivate: isPrivate || false,
      },
    });

    return Response.json({ contest });
  } catch (error: any) {
    console.error("Contest create error:", error);
    return Response.json({ error: "Failed to create contest" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const contests = await prisma.contest.findMany({
      orderBy: { startTime: "desc" },
      include: {
        instructor: { select: { name: true } },
        _count: { select: { problems: true, enrollments: true } },
      },
    });

    return Response.json({ contests });
  } catch (error: any) {
    console.error("Contests fetch error:", error);
    return Response.json({ contests: [] });
  }
}
