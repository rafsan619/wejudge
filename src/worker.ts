/**
 * WeJudge Submission Worker
 * 
 * This worker listens to the BullMQ "submission-queue" and processes
 * code submissions by interacting with external Online Judges via Playwright.
 * 
 * Run with: npx tsx src/worker.ts
 */

import "dotenv/config";
import { Worker, Job } from "bullmq";
import { PrismaClient } from "./generated/prisma";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
// import { chromium } from "playwright";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });


interface SubmissionJob {
  submissionId: string;
  code: string;
  language: string;
  externalUrl: string;
  externalOj: string;
}

const worker = new Worker<SubmissionJob>(
  "submission-queue",
  async (job: Job<SubmissionJob>) => {
    const { submissionId, code, language, externalUrl, externalOj } = job.data;

    console.log(`[Worker] Processing submission ${submissionId}`);
    console.log(`[Worker] OJ: ${externalOj}, URL: ${externalUrl}`);
    console.log(`[Worker] Language: ${language}, Code length: ${code.length}`);

    // Step 1: Update status to JUDGING
    await prisma.submission.update({
      where: { id: submissionId },
      data: { status: "JUDGING" },
    });

    try {
      // Step 2: Launch headless browser and submit to external OJ
      // ============================================================
      // MOCK IMPLEMENTATION - Replace with actual Playwright logic
      // ============================================================

      /*
      // ---- ACTUAL PLAYWRIGHT IMPLEMENTATION (uncomment when ready) ----
      
      const browser = await chromium.launch({ headless: true });
      const context = await browser.newContext();
      const page = await context.newPage();

      if (externalOj === "Codeforces") {
        // Navigate to Codeforces login
        await page.goto("https://codeforces.com/enter");
        
        // Log in with bot account
        await page.fill('#handleOrEmail', process.env.CF_BOT_USERNAME || '');
        await page.fill('#password', process.env.CF_BOT_PASSWORD || '');
        await page.click('.submit');
        await page.waitForNavigation();

        // Navigate to submission page
        // Extract contest/problem from URL
        const match = externalUrl.match(/problem(?:set\/problem)?\/(\d+)\/([A-Za-z]\d?)/);
        if (!match) throw new Error("Invalid CF URL");
        const contestId = match[1];
        const problemLetter = match[2];

        await page.goto(`https://codeforces.com/contest/${contestId}/submit`);
        
        // Select problem
        await page.selectOption('select[name="submittedProblemIndex"]', problemLetter);
        
        // Select language
        const langMap: Record<string, string> = {
          'cpp': '54',     // GNU G++17 7.3.0
          'python': '31',  // Python 3.8.10
          'java': '60',    // Java 11.0.6
        };
        await page.selectOption('select[name="programTypeId"]', langMap[language] || '54');
        
        // Paste code
        await page.fill('#sourceCodeTextarea', code);
        
        // Submit
        await page.click('.submit');
        await page.waitForNavigation();

        // Step 3: Poll for verdict every 2 seconds
        let verdict = 'PENDING';
        let runtime = '';
        let memory = '';
        
        for (let i = 0; i < 60; i++) { // Max 2 minutes
          await new Promise(resolve => setTimeout(resolve, 2000));
          
          // Check submission status page
          await page.reload();
          
          const statusCell = await page.$('.status-cell .verdict-accepted, .status-cell .verdict-rejected');
          if (statusCell) {
            const verdictText = await statusCell.textContent();
            if (verdictText?.includes('Accepted')) {
              verdict = 'ACCEPTED';
            } else if (verdictText?.includes('Wrong answer')) {
              verdict = 'WRONG_ANSWER';
            } else if (verdictText?.includes('Time limit')) {
              verdict = 'TLE';
            } else if (verdictText?.includes('Memory limit')) {
              verdict = 'MLE';
            } else if (verdictText?.includes('Runtime error')) {
              verdict = 'RUNTIME_ERROR';
            } else if (verdictText?.includes('Compilation error')) {
              verdict = 'COMPILATION_ERROR';
            } else {
              verdict = 'ERROR';
            }
            break;
          }
        }

        await browser.close();
        
        // Map verdict to our status enum
        await prisma.submission.update({
          where: { id: submissionId },
          data: {
            status: verdict as any,
            runtime: runtime || null,
            memory: memory || null,
            verdict: verdict,
          },
        });
      }
      */

      // ---- MOCK: Simulate judging delay and random verdict ----
      await new Promise((resolve) => setTimeout(resolve, 3000));

      const verdicts = [
        "ACCEPTED",
        "ACCEPTED",
        "ACCEPTED",
        "WRONG_ANSWER",
        "TLE",
        "RUNTIME_ERROR",
      ];
      const randomVerdict = verdicts[Math.floor(Math.random() * verdicts.length)];
      const randomRuntime = `${Math.floor(Math.random() * 2000)}ms`;
      const randomMemory = `${Math.floor(Math.random() * 256)}MB`;

      // Step 3: Update with final verdict
      await prisma.submission.update({
        where: { id: submissionId },
        data: {
          status: randomVerdict as any,
          runtime: randomRuntime,
          memory: randomMemory,
          verdict: randomVerdict,
        },
      });

      console.log(`[Worker] Submission ${submissionId} → ${randomVerdict}`);
    } catch (error: any) {
      console.error(`[Worker] Error processing ${submissionId}:`, error);

      // Update with error status
      await prisma.submission.update({
        where: { id: submissionId },
        data: {
          status: "ERROR",
          verdict: error.message || "Unknown error",
        },
      });
    }
  },
  {
    connection: {
      host: process.env.REDIS_HOST || "localhost",
      port: parseInt(process.env.REDIS_PORT || "6379"),
    },
    concurrency: 3, // Process up to 3 submissions concurrently
  }
);

worker.on("completed", (job) => {
  console.log(`[Worker] Job ${job.id} completed`);
});

worker.on("failed", (job, err) => {
  console.error(`[Worker] Job ${job?.id} failed:`, err.message);
});

worker.on("ready", () => {
  console.log("[Worker] 🚀 Submission worker is ready and listening...");
});

console.log("[Worker] Starting submission worker...");
