"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { BookOpen, Search, ExternalLink, Filter } from "lucide-react";
import { Button, Input } from "@/components/ui/FormElements";
import { EmptyState } from "@/components/ui/Cards";

interface Problem {
  id: string;
  title: string;
  externalOj: string;
  externalUrl: string;
  difficulty?: string;
  tags: string[];
}

export default function ProblemsPage() {
  const [problems, setProblems] = useState<Problem[]>([]);
  const [search, setSearch] = useState("");
  const [ojFilter, setOjFilter] = useState("");
  const [showScrape, setShowScrape] = useState(false);
  const [scrapeUrl, setScrapeUrl] = useState("");
  const [scrapeLoading, setScrapeLoading] = useState(false);
  const [scrapeMsg, setScrapeMsg] = useState("");

  useEffect(() => {
    fetch("/api/problems").then(r => r.json()).then(d => {
      if (d.problems) setProblems(d.problems);
    }).catch(() => {});
  }, []);

  const handleScrape = async () => {
    setScrapeLoading(true);
    setScrapeMsg("");
    try {
      const res = await fetch("/api/problems/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: scrapeUrl }),
      });
      const data = await res.json();
      if (res.ok) {
        setScrapeMsg("Problem scraped successfully!");
        setScrapeUrl("");
        // Refresh list
        const r2 = await fetch("/api/problems");
        const d2 = await r2.json();
        if (d2.problems) setProblems(d2.problems);
      } else {
        setScrapeMsg(data.error || "Scraping failed");
      }
    } catch {
      setScrapeMsg("Network error");
    } finally {
      setScrapeLoading(false);
    }
  };

  const filtered = problems.filter(p => {
    const matchSearch = p.title.toLowerCase().includes(search.toLowerCase());
    const matchOj = !ojFilter || p.externalOj === ojFilter;
    return matchSearch && matchOj;
  });

  const getDifficultyColor = (d?: string) => {
    if (!d) return "text-text-muted";
    const dl = d.toLowerCase();
    if (dl.includes("easy")) return "text-emerald-400";
    if (dl.includes("medium")) return "text-amber-400";
    if (dl.includes("hard")) return "text-red-400";
    return "text-text-muted";
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-6 space-y-6 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Problem Archive</h1>
          <p className="text-sm text-text-muted mt-1">{problems.length} problems from multiple judges</p>
        </div>
        <Button size="sm" onClick={() => setShowScrape(!showScrape)}>
          + Scrape Problem
        </Button>
      </div>

      {/* Scrape form */}
      {showScrape && (
        <div className="rounded-xl border border-border-primary bg-bg-card p-5 space-y-3">
          <p className="text-sm font-medium">Import a problem from Codeforces or LeetCode</p>
          <div className="flex gap-3">
            <input
              className="flex-1 px-3 py-2 rounded-lg bg-bg-elevated border border-border-primary text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent-primary/50"
              placeholder="https://codeforces.com/problemset/problem/1/A"
              value={scrapeUrl}
              onChange={e => setScrapeUrl(e.target.value)}
            />
            <Button onClick={handleScrape} loading={scrapeLoading}>Scrape</Button>
          </div>
          {scrapeMsg && <p className="text-sm text-accent-secondary">{scrapeMsg}</p>}
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <input
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-bg-card border border-border-primary text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-accent-primary/50"
            placeholder="Search problems..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select
          className="px-3 py-2 rounded-lg bg-bg-card border border-border-primary text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-primary/50"
          value={ojFilter}
          onChange={e => setOjFilter(e.target.value)}
        >
          <option value="">All Judges</option>
          <option value="Codeforces">Codeforces</option>
          <option value="LeetCode">LeetCode</option>
        </select>
      </div>

      {/* Problems table */}
      <div className="rounded-xl border border-border-primary bg-bg-card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border-secondary text-left text-xs text-text-muted uppercase tracking-wider">
              <th className="p-4">Problem</th>
              <th className="p-4">Judge</th>
              <th className="p-4">Difficulty</th>
              <th className="p-4">Tags</th>
              <th className="p-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-secondary">
            {filtered.length === 0 ? (
              <tr><td colSpan={5}><EmptyState icon={BookOpen} title="No Problems" description="Scrape your first problem to get started." /></td></tr>
            ) : filtered.map(p => (
              <tr key={p.id} className="hover:bg-bg-hover transition-colors">
                <td className="p-4">
                  <Link href={`/arena/${p.id}`} className="text-sm font-medium hover:text-accent-secondary transition-colors">{p.title}</Link>
                </td>
                <td className="p-4">
                  <span className="text-xs px-2 py-1 rounded-full bg-bg-elevated border border-border-primary">{p.externalOj}</span>
                </td>
                <td className="p-4">
                  <span className={`text-xs font-medium ${getDifficultyColor(p.difficulty)}`}>{p.difficulty || "—"}</span>
                </td>
                <td className="p-4">
                  <div className="flex flex-wrap gap-1">
                    {p.tags.slice(0, 3).map((t, i) => (
                      <span key={i} className="text-xs px-1.5 py-0.5 rounded bg-accent-primary/10 text-accent-secondary">{t}</span>
                    ))}
                  </div>
                </td>
                <td className="p-4 text-right">
                  <div className="flex items-center gap-2 justify-end">
                    <Link href={`/arena/${p.id}`}>
                      <Button variant="secondary" size="sm">Solve</Button>
                    </Link>
                    <a href={p.externalUrl} target="_blank" rel="noopener noreferrer" className="text-text-muted hover:text-text-primary transition-colors">
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
