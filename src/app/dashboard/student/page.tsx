"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { StatCard, StatusBadge, EmptyState } from "@/components/ui/Cards";
import {
  Trophy, Code2, CheckCircle, Flame, Calendar,
  BookOpen, TrendingUp, Target, ArrowRight,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

export default function StudentDashboard() {
  const [stats, setStats] = useState({ solved: 0, attempted: 0, contests: 0, streak: 0 });
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [contests, setContests] = useState<any[]>([]);
  const [heatmap, setHeatmap] = useState<Record<string, number>>({});

  useEffect(() => {
    fetch("/api/dashboard/student").then(r => r.json()).then(d => {
      if (d.stats) setStats(d.stats);
      if (d.submissions) setSubmissions(d.submissions);
      if (d.contests) setContests(d.contests);
      if (d.heatmap) setHeatmap(d.heatmap);
    }).catch(() => {});
  }, []);

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold">Student Dashboard</h1>
        <p className="text-sm text-text-muted mt-1">Track your progress and keep coding</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Problems Solved" value={stats.solved} icon={CheckCircle} trend={{ value: 15, positive: true }} />
        <StatCard title="Attempted" value={stats.attempted} icon={Target} />
        <StatCard title="Contests Joined" value={stats.contests} icon={Trophy} />
        <StatCard title="Day Streak" value={stats.streak} icon={Flame} />
      </div>

      {/* Activity Heatmap */}
      <div className="rounded-xl border border-border-primary bg-bg-card p-5">
        <h2 className="font-semibold flex items-center gap-2 mb-4">
          <Calendar className="w-4 h-4 text-accent-secondary" /> Activity Heatmap
        </h2>
        <ActivityHeatmap data={heatmap} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Assigned Contests */}
        <div className="rounded-xl border border-border-primary bg-bg-card">
          <div className="flex items-center justify-between p-5 border-b border-border-secondary">
            <h2 className="font-semibold flex items-center gap-2"><Trophy className="w-4 h-4 text-accent-secondary" /> My Contests</h2>
            <Link href="/contests" className="text-xs text-accent-secondary hover:underline">View All</Link>
          </div>
          <div className="divide-y divide-border-secondary">
            {contests.length === 0 ? (
              <EmptyState icon={Trophy} title="No Contests" description="Join a contest to start competing!" />
            ) : contests.slice(0, 5).map((c: any) => (
              <Link key={c.id} href={`/contests/${c.id}`} className="block p-4 hover:bg-bg-hover transition-colors">
                <p className="text-sm font-medium">{c.title}</p>
                <p className="text-xs text-text-muted mt-1">{formatDate(c.startTime)} - {formatDate(c.endTime)}</p>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Submissions */}
        <div className="rounded-xl border border-border-primary bg-bg-card">
          <div className="flex items-center justify-between p-5 border-b border-border-secondary">
            <h2 className="font-semibold flex items-center gap-2"><Code2 className="w-4 h-4 text-accent-secondary" /> Recent Submissions</h2>
          </div>
          <div className="divide-y divide-border-secondary">
            {submissions.length === 0 ? (
              <EmptyState icon={Code2} title="No Submissions Yet" description="Head to the problems page and start solving!" action={
                <Link href="/problems" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg gradient-primary text-white text-sm font-medium">
                  Browse Problems <ArrowRight className="w-4 h-4" />
                </Link>
              } />
            ) : submissions.slice(0, 8).map((s: any) => (
              <div key={s.id} className="p-4 hover:bg-bg-hover transition-colors flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">{s.problem?.title || "Problem"}</p>
                  <p className="text-xs text-text-muted mt-0.5">{s.language} · {formatDate(s.createdAt)}</p>
                </div>
                <StatusBadge status={s.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ActivityHeatmap({ data }: { data: Record<string, number> }) {
  // Generate last 20 weeks of data
  const weeks = 20;
  const days = weeks * 7;
  const cells = [];
  const today = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const key = date.toISOString().split("T")[0];
    const count = data[key] || 0;
    cells.push({ date: key, count });
  }

  const getColor = (count: number) => {
    if (count === 0) return "bg-bg-elevated";
    if (count <= 1) return "bg-emerald-900/50";
    if (count <= 3) return "bg-emerald-700/60";
    if (count <= 5) return "bg-emerald-500/70";
    return "bg-emerald-400";
  };

  // Arrange into columns (weeks)
  const columns: typeof cells[] = [];
  for (let i = 0; i < cells.length; i += 7) {
    columns.push(cells.slice(i, i + 7));
  }

  return (
    <div className="flex gap-1 overflow-x-auto pb-2">
      {columns.map((week, wi) => (
        <div key={wi} className="flex flex-col gap-1">
          {week.map((day, di) => (
            <div
              key={di}
              title={`${day.date}: ${day.count} submissions`}
              className={`w-3 h-3 rounded-sm ${getColor(day.count)} transition-colors hover:ring-1 hover:ring-accent-primary/50`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
