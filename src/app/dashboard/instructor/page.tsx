"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { StatCard, StatusBadge, EmptyState } from "@/components/ui/Cards";
import { Button } from "@/components/ui/FormElements";
import {
  Trophy, Users, Code2, Plus, Clock, ExternalLink,
  BookOpen, TrendingUp, Search, Filter,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

interface Contest { id: string; title: string; startTime: string; endTime: string; _count?: { problems: number; enrollments: number }; }
interface Submission { id: string; status: string; language: string; createdAt: string; user?: { name: string }; problem?: { title: string }; }

export default function InstructorDashboard() {
  const [contests, setContests] = useState<Contest[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [stats, setStats] = useState({ totalStudents: 0, totalContests: 0, totalSubmissions: 0, acceptRate: 0 });
  const [showCreateContest, setShowCreateContest] = useState(false);

  useEffect(() => {
    fetch("/api/dashboard/instructor").then(r => r.json()).then(d => {
      if (d.contests) setContests(d.contests);
      if (d.submissions) setSubmissions(d.submissions);
      if (d.stats) setStats(d.stats);
    }).catch(() => {});
  }, []);

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Instructor Dashboard</h1>
          <p className="text-sm text-text-muted mt-1">Manage contests, track student progress</p>
        </div>
        <div className="flex gap-3">
          <Link href="/problems">
            <Button variant="secondary" size="sm"><BookOpen className="w-4 h-4" /> Scrape Problem</Button>
          </Link>
          <Button size="sm" onClick={() => setShowCreateContest(true)}><Plus className="w-4 h-4" /> Create Contest</Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Students" value={stats.totalStudents} icon={Users} trend={{ value: 12, positive: true }} />
        <StatCard title="Active Contests" value={stats.totalContests} icon={Trophy} />
        <StatCard title="Submissions" value={stats.totalSubmissions} icon={Code2} trend={{ value: 8, positive: true }} />
        <StatCard title="Accept Rate" value={`${stats.acceptRate}%`} icon={TrendingUp} />
      </div>

      {/* Contests & Submissions */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Active Contests */}
        <div className="rounded-xl border border-border-primary bg-bg-card">
          <div className="flex items-center justify-between p-5 border-b border-border-secondary">
            <h2 className="font-semibold flex items-center gap-2"><Trophy className="w-4 h-4 text-accent-secondary" /> Active Contests</h2>
            <Link href="/contests" className="text-xs text-accent-secondary hover:underline">View All</Link>
          </div>
          <div className="divide-y divide-border-secondary">
            {contests.length === 0 ? (
              <EmptyState icon={Trophy} title="No Contests" description="Create your first contest to get started." />
            ) : contests.slice(0, 5).map(c => (
              <div key={c.id} className="p-4 hover:bg-bg-hover transition-colors">
                <div className="flex items-start justify-between">
                  <div>
                    <Link href={`/contests/${c.id}`} className="font-medium text-sm hover:text-accent-secondary transition-colors">{c.title}</Link>
                    <div className="flex items-center gap-3 mt-1 text-xs text-text-muted">
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {formatDate(c.startTime)}</span>
                      <span>{c._count?.problems || 0} problems</span>
                      <span>{c._count?.enrollments || 0} students</span>
                    </div>
                  </div>
                  <StatusBadge status={new Date(c.endTime) > new Date() ? "JUDGING" : "ACCEPTED"} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Submissions */}
        <div className="rounded-xl border border-border-primary bg-bg-card">
          <div className="flex items-center justify-between p-5 border-b border-border-secondary">
            <h2 className="font-semibold flex items-center gap-2"><Code2 className="w-4 h-4 text-accent-secondary" /> Recent Submissions</h2>
            <Link href="/submissions" className="text-xs text-accent-secondary hover:underline">View All</Link>
          </div>
          <div className="divide-y divide-border-secondary">
            {submissions.length === 0 ? (
              <EmptyState icon={Code2} title="No Submissions" description="Submissions will appear here once students start coding." />
            ) : submissions.slice(0, 8).map(s => (
              <div key={s.id} className="p-4 hover:bg-bg-hover transition-colors flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">{s.problem?.title || "Problem"}</p>
                  <p className="text-xs text-text-muted mt-0.5">{s.user?.name || "Student"} · {s.language} · {formatDate(s.createdAt)}</p>
                </div>
                <StatusBadge status={s.status} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Create Contest Modal */}
      {showCreateContest && <CreateContestModal onClose={() => setShowCreateContest(false)} />}
    </div>
  );
}

function CreateContestModal({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState({ title: "", description: "", startTime: "", endTime: "", isPrivate: false });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch("/api/contests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      onClose();
      window.location.reload();
    } catch {} finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-lg rounded-2xl border border-border-primary bg-bg-card p-6 animate-fade-in-up" onClick={e => e.stopPropagation()}>
        <h2 className="text-xl font-bold mb-4">Create Contest</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-text-secondary">Title</label>
            <input className="w-full px-3 py-2 rounded-lg bg-bg-elevated border border-border-primary text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent-primary/50" value={form.title} onChange={e => setForm({...form, title: e.target.value})} required />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-text-secondary">Description</label>
            <textarea className="w-full px-3 py-2 rounded-lg bg-bg-elevated border border-border-primary text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent-primary/50 resize-none h-20" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-text-secondary">Start Time</label>
              <input type="datetime-local" className="w-full px-3 py-2 rounded-lg bg-bg-elevated border border-border-primary text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent-primary/50" value={form.startTime} onChange={e => setForm({...form, startTime: e.target.value})} required />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-text-secondary">End Time</label>
              <input type="datetime-local" className="w-full px-3 py-2 rounded-lg bg-bg-elevated border border-border-primary text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent-primary/50" value={form.endTime} onChange={e => setForm({...form, endTime: e.target.value})} required />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
            <input type="checkbox" checked={form.isPrivate} onChange={e => setForm({...form, isPrivate: e.target.checked})} className="rounded" /> Private Contest
          </label>
          <div className="flex gap-3 justify-end pt-2">
            <Button variant="ghost" type="button" onClick={onClose}>Cancel</Button>
            <Button type="submit" loading={loading}>Create Contest</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
