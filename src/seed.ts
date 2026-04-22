/**
 * Database Seed Script
 * Run: npx tsx src/seed.ts
 * 
 * Creates demo users (student, instructor, admin)
 * and a sample problem + contest for testing.
 */

import "dotenv/config";
import { PrismaClient } from "./generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database...\n");

  // 1. Create demo users
  const student = await prisma.user.upsert({
    where: { email: "student@demo.com" },
    update: {},
    create: {
      name: "Demo Student",
      email: "student@demo.com",
      password: "demo123",
      role: "STUDENT",
    },
  });
  console.log(`✅ Student: ${student.email} (${student.id})`);

  const instructor = await prisma.user.upsert({
    where: { email: "instructor@demo.com" },
    update: {},
    create: {
      name: "Demo Instructor",
      email: "instructor@demo.com",
      password: "demo123",
      role: "INSTRUCTOR",
    },
  });
  console.log(`✅ Instructor: ${instructor.email} (${instructor.id})`);

  const admin = await prisma.user.upsert({
    where: { email: "admin@demo.com" },
    update: {},
    create: {
      name: "Admin User",
      email: "admin@demo.com",
      password: "demo123",
      role: "ADMIN",
    },
  });
  console.log(`✅ Admin: ${admin.email} (${admin.id})`);

  // 2. Create a sample problem
  const problem = await prisma.problem.upsert({
    where: { externalUrl: "https://codeforces.com/problemset/problem/1/A" },
    update: {},
    create: {
      title: "1A - Theatre Square",
      externalOj: "Codeforces",
      externalUrl: "https://codeforces.com/problemset/problem/1/A",
      externalId: "1A",
      description: `Theatre Square in the capital city of Berland has a rectangular shape with the size n × m meters. On the occasion of the city's anniversary, a decision was made to pave the square with square granite flagstones. Each flagstone is of the size a × a.

What is the least number of flagstones needed to pave the Square? It's allowed to cover the surface larger than the Theatre Square, but the Square has to be covered. It's not allowed to break the flagstones. The sides of the flagstones should be parallel to the sides of the Square.`,
      timeLimit: "1 second",
      memoryLimit: "256 megabytes",
      sampleInputs: ["6 6 4"],
      sampleOutputs: ["4"],
      difficulty: "Easy",
      tags: ["math", "implementation"],
    },
  });
  console.log(`✅ Problem: ${problem.title}`);

  // 3. Create a sample contest
  const now = new Date();
  const endTime = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 1 week from now

  const contest = await prisma.contest.upsert({
    where: { id: "demo-contest" },
    update: {},
    create: {
      id: "demo-contest",
      title: "Welcome Contest — Week 1",
      description: "A practice contest to get started with WeJudge. Solve the problems and test your skills!",
      instructorId: instructor.id,
      startTime: now,
      endTime: endTime,
      isPrivate: false,
    },
  });
  console.log(`✅ Contest: ${contest.title}`);

  // 4. Add problem to contest
  await prisma.contestProblem.upsert({
    where: { contestId_problemId: { contestId: contest.id, problemId: problem.id } },
    update: {},
    create: {
      contestId: contest.id,
      problemId: problem.id,
      label: "A",
    },
  });
  console.log(`✅ Added problem to contest as "A"`);

  // 5. Enroll student in contest
  await prisma.contestEnrollment.upsert({
    where: { userId_contestId: { userId: student.id, contestId: contest.id } },
    update: {},
    create: {
      userId: student.id,
      contestId: contest.id,
    },
  });
  console.log(`✅ Enrolled student in contest`);

  // 6. Create a sample submission
  await prisma.submission.create({
    data: {
      userId: student.id,
      problemId: problem.id,
      code: '#include <bits/stdc++.h>\nusing namespace std;\nint main() {\n    long long n, m, a;\n    cin >> n >> m >> a;\n    cout << ((n + a - 1) / a) * ((m + a - 1) / a) << endl;\n    return 0;\n}\n',
      language: "cpp",
      status: "ACCEPTED",
      runtime: "31ms",
      memory: "3.6MB",
      verdict: "Accepted",
    },
  });
  console.log(`✅ Created sample submission (ACCEPTED)`);

  console.log("\n🎉 Seeding complete! You can now log in with:");
  console.log("   Student:    student@demo.com / demo123");
  console.log("   Instructor: instructor@demo.com / demo123");
  console.log("   Admin:      admin@demo.com / demo123");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
    process.exit(0);
  });
