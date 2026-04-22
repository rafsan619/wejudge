import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";

// POST /api/submit
// Saves submission to DB and simulates judging (Redis/worker optional)
export async function POST(request: NextRequest) {
  try {
    const { problemId, code, language } = await request.json();

    if (!problemId || !code || !language) {
      return Response.json(
        { error: "problemId, code, and language are required" },
        { status: 400 }
      );
    }

    // Verify problem exists
    const problem = await prisma.problem.findUnique({
      where: { id: problemId },
      select: { id: true, externalUrl: true, externalOj: true },
    });

    if (!problem) {
      return Response.json({ error: "Problem not found" }, { status: 404 });
    }

    // TODO: Get actual user ID from session
    let user = await prisma.user.findFirst({
      where: { email: "student@demo.com" },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          name: "Demo Student",
          email: "student@demo.com",
          password: "demo123",
          role: "STUDENT",
        },
      });
    }

    // Simulate judging: pick a random verdict
    const verdicts = ["ACCEPTED", "ACCEPTED", "ACCEPTED", "WRONG_ANSWER", "TLE", "RUNTIME_ERROR"];
    const randomVerdict = verdicts[Math.floor(Math.random() * verdicts.length)];
    const randomRuntime = `${Math.floor(Math.random() * 500) + 15}ms`;
    const randomMemory = `${(Math.random() * 64 + 1).toFixed(1)}MB`;

    // Create submission directly with a verdict (simulated)
    const submission = await prisma.submission.create({
      data: {
        userId: user.id,
        problemId,
        code,
        language,
        status: randomVerdict as any,
        runtime: randomRuntime,
        memory: randomMemory,
        verdict: randomVerdict,
      },
    });

    return Response.json({
      submission: {
        id: submission.id,
        status: submission.status,
        language: submission.language,
        runtime: submission.runtime,
        memory: submission.memory,
        createdAt: submission.createdAt,
      },
    });
  } catch (error: any) {
    console.error("Submit error:", error);
    return Response.json({ error: "Submission failed" }, { status: 500 });
  }
}
