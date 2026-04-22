import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";

// POST /api/problems/scrape
// Accepts a Codeforces or LeetCode URL and scrapes the problem
export async function POST(request: NextRequest) {
  try {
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
      const user = await prisma.user.findFirst({
        where: { cfCookies: { not: null } },
        select: { cfCookies: true },
        orderBy: { updatedAt: "desc" },
      });
      cfCookies = user?.cfCookies || null;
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
  } catch (error: any) {
    console.error("Scrape error:", error);
    return Response.json({ error: error.message || "Scraping failed" }, { status: 500 });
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
      const problems = apiData.result?.problems || [];
      const prob = problems.find((p: any) => p.index === problemLetter);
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
      fetchHeaders.Cookie = `JSESSIONID=${cfCookies}`;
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
  } catch (err: any) {
    console.warn("HTML scrape failed (will use API data):", err.message);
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
      tags: (q.topicTags || []).map((t: any) => t.name),
    };
  } catch (err: any) {
    throw new Error(`Failed to scrape LeetCode: ${err.message}`);
  }
}
