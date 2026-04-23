import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";
import {
  decryptSecret,
  encryptSecret,
  getEstimatedSessionExpiry,
  loginCodeforcesAndGetCookieHeader,
  normalizeCookieHeader,
  verifyCodeforcesCookieHeader,
} from "@/lib/codeforces";
import { resolveCurrentUserId } from "@/lib/current-user";

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Unknown error";
}

// POST /api/problems/scrape
// Accepts a Codeforces or LeetCode URL and scrapes the problem
export async function POST(request: NextRequest) {
  try {
    const userId = await resolveCurrentUserId();
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { url } = await request.json();

    if (!url) {
      return Response.json({ error: "URL is required" }, { status: 400 });
    }

    // Check if problem already exists
    const existing = await prisma.problem.findUnique({
      where: { externalUrl: url },
    });
    if (existing) {
      return Response.json({ problem: existing, message: "Problem already exists" });
    }

    let problemData;

    // Load stored CF cookies for authenticated scraping
    let cfCookies: string | null = null;
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          cfCookies: true,
          cfLogin: true,
          cfPassword: true,
        },
      });

      const decryptedCookies = decryptSecret(user?.cfCookies);
      if (decryptedCookies && (await verifyCodeforcesCookieHeader(decryptedCookies))) {
        cfCookies = decryptedCookies;
      } else if (user?.cfLogin && user.cfPassword) {
        const password = decryptSecret(user.cfPassword);
        if (password) {
          try {
            const refreshedCookies = await loginCodeforcesAndGetCookieHeader(user.cfLogin, password);
            const now = new Date();
            const expiresAt = getEstimatedSessionExpiry();
            await prisma.user.update({
              where: { id: user.id },
              data: {
                cfCookies: encryptSecret(refreshedCookies),
                cfSessionStatus: "CONNECTED",
                cfLastVerifiedAt: now,
                cfExpiresAt: expiresAt,
              },
            });
            cfCookies = refreshedCookies;
          } catch {
            await prisma.user.update({
              where: { id: user.id },
              data: {
                cfSessionStatus: "EXPIRED",
                cfLastVerifiedAt: new Date(),
                cfExpiresAt: null,
              },
            });
          }
        }
      }
    } catch { /* ignore */ }

    if (url.includes("codeforces.com")) {
      problemData = await scrapeCodeforces(url, cfCookies);
    } else if (url.includes("leetcode.com")) {
      problemData = await scrapeLeetCode(url);
    } else {
      return Response.json({ error: "Unsupported Online Judge. Use Codeforces or LeetCode URLs." }, { status: 400 });
    }

    // Save to database
    const problem = await prisma.problem.create({
      data: problemData,
    });

    return Response.json({ problem, message: "Problem scraped successfully" });
  } catch (error: unknown) {
    console.error("Scrape error:", error);
    return Response.json({ error: getErrorMessage(error) || "Scraping failed" }, { status: 500 });
  }
}

async function scrapeCodeforces(url: string, cfCookies: string | null = null) {
  // Parse contest and problem ID from URL
  const match = url.match(/problem(?:set\/problem)?\/([\d]+)\/([A-Za-z]\d?)/);
  if (!match) throw new Error("Invalid Codeforces URL format");

  const contestId = match[1];
  const problemLetter = match[2];

  // Step 1: Get metadata from Codeforces API (reliable, no 403)
  let apiName = "";
  let apiTags: string[] = [];
  let apiRating: string | null = null;

  try {
    const apiRes = await fetch(
      `https://codeforces.com/api/contest.standings?contestId=${contestId}&from=1&count=1`
    );
    const apiData = await apiRes.json();
    if (apiData.status === "OK") {
      const problems = (apiData.result?.problems || []) as Array<{
        index?: string;
        name?: string;
        tags?: string[];
        rating?: number;
      }>;
      const prob = problems.find((p) => p.index === problemLetter);
      if (prob) {
        apiName = prob.name || "";
        apiTags = prob.tags || [];
        apiRating = prob.rating ? String(prob.rating) : null;
      }
    }
  } catch {
    // API failed, fall back to scraping
  }

  // Step 2: Scrape the HTML page with a real browser User-Agent
  let description = "";
  let timeLimit = "2 seconds";
  let memoryLimit = "256 megabytes";
  const sampleInputs: string[] = [];
  const sampleOutputs: string[] = [];

  try {
    const fetchHeaders: Record<string, string> = {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "en-US,en;q=0.9",
    };
    // If we have stored CF cookies, include them
    if (cfCookies) {
      fetchHeaders.Cookie = normalizeCookieHeader(cfCookies);
    }
    const res = await fetch(url, { headers: fetchHeaders });

    if (res.ok) {
      const html = await res.text();

      // Extract title from HTML (backup for API)
      if (!apiName) {
        const titleMatch = html.match(/<div class="title">\s*[A-Za-z]\d?\.\s*(.*?)<\/div>/);
        if (titleMatch) apiName = titleMatch[1].trim();
      }

      // Extract time limit
      const timeMatch = html.match(/time limit per test<\/div>\s*<div class="property-value">(.*?)<\/div>/s);
      if (timeMatch) timeLimit = timeMatch[1].trim();

      // Extract memory limit
      const memMatch = html.match(/memory limit per test<\/div>\s*<div class="property-value">(.*?)<\/div>/s);
      if (memMatch) memoryLimit = memMatch[1].trim();

      // Extract problem statement
      const stmtMatch = html.match(/<div class="problem-statement">([\s\S]*?)<div class="input-specification">/);
      if (stmtMatch) {
        description = stmtMatch[1]
          .replace(/<br\s*\/?>/g, "\n")
          .replace(/<\/p>/g, "\n")
          .replace(/<\/div>/g, "\n")
          .replace(/<[^>]*>/g, "")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&amp;/g, "&")
          .replace(/&nbsp;/g, " ")
          .replace(/\n{3,}/g, "\n\n")
          .trim();
      }

      // Extract sample inputs/outputs
      const inputRegex = /<div class="input">\s*<div class="section-title">Input<\/div>\s*<pre[^>]*>([\s\S]*?)<\/pre>/g;
      const outputRegex = /<div class="output">\s*<div class="section-title">Output<\/div>\s*<pre[^>]*>([\s\S]*?)<\/pre>/g;

      let m;
      while ((m = inputRegex.exec(html)) !== null) {
        sampleInputs.push(m[1].replace(/<br\s*\/?>/g, "\n").replace(/<[^>]*>/g, "").trim());
      }
      while ((m = outputRegex.exec(html)) !== null) {
        sampleOutputs.push(m[1].replace(/<br\s*\/?>/g, "\n").replace(/<[^>]*>/g, "").trim());
      }
    }
  } catch (err: unknown) {
    console.warn("HTML scrape failed (will use API data):", getErrorMessage(err));
  }

  // Build the title
  const title = apiName
    ? `${contestId}${problemLetter} - ${apiName}`
    : `CF ${contestId}${problemLetter}`;

  // If HTML scraping failed, create a description from API data
  if (!description) {
    description = apiName
      ? `**${title}**\n\nTime Limit: ${timeLimit}\nMemory Limit: ${memoryLimit}\n\nProblem statement could not be loaded from Codeforces (anti-scraping protection). Please view the original problem at:\n${url}`
      : `Problem description could not be loaded. View the original at: ${url}`;
  }

  // Map difficulty from rating
  let difficulty: string | null = null;
  if (apiRating) {
    const rating = parseInt(apiRating);
    if (rating <= 1000) difficulty = "Easy";
    else if (rating <= 1500) difficulty = "Medium";
    else if (rating <= 2000) difficulty = "Hard";
    else difficulty = "Expert";
  }

  return {
    title,
    externalOj: "Codeforces",
    externalUrl: url,
    externalId: `${contestId}${problemLetter}`,
    description,
    timeLimit,
    memoryLimit,
    sampleInputs,
    sampleOutputs,
    difficulty,
    tags: apiTags,
  };
}

async function scrapeLeetCode(url: string) {
  // Extract slug from URL
  const match = url.match(/problems\/([a-z0-9-]+)/);
  if (!match) throw new Error("Invalid LeetCode URL format");

  const slug = match[1];

  try {
    // Use LeetCode GraphQL API
    const res = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
      },
      body: JSON.stringify({
        query: `query getQuestion($titleSlug: String!) {
          question(titleSlug: $titleSlug) {
            questionId
            title
            content
            difficulty
            topicTags { name }
            sampleTestCase
          }
        }`,
        variables: { titleSlug: slug },
      }),
    });

    const data = await res.json();
    const q = data?.data?.question;

    if (!q) throw new Error("Problem not found on LeetCode");

    // Parse description from HTML
    const description = (q.content || "")
      .replace(/<br\s*\/?>/g, "\n")
      .replace(/<\/p>/g, "\n")
      .replace(/<\/li>/g, "\n")
      .replace(/<[^>]*>/g, "")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&")
      .replace(/&nbsp;/g, " ")
      .replace(/&quot;/g, '"')
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    return {
      title: `${q.questionId}. ${q.title}`,
      externalOj: "LeetCode",
      externalUrl: url,
      externalId: slug,
      description,
      timeLimit: null,
      memoryLimit: null,
      sampleInputs: q.sampleTestCase ? [q.sampleTestCase] : [],
      sampleOutputs: [],
      difficulty: q.difficulty || null,
      tags: (q.topicTags || []).map((t: { name?: string }) => t.name || "").filter(Boolean),
    };
  } catch (err: unknown) {
    throw new Error(`Failed to scrape LeetCode: ${getErrorMessage(err)}`);
  }
}
