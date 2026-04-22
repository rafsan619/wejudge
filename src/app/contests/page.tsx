"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Trophy, Clock, Users, BookOpen, Calendar } from "lucide-react";
import { Button } from "@/components/ui/FormElements";
import { EmptyState } from "@/components/ui/Cards";
import { formatDate } from "@/lib/utils";

interface Contest {
  id: string;
  title: string;
  description?: string;
  startTime: string;
  endTime: string;
  isPrivate: boolean;
  instructor?: { name: string };
  _count?: { problems: number; enrollments: number };
}

export default function ContestsPage() {
  const [contests, setContests] = useState<Contest[]>([]);

  useEffect(() => {
    fetch("/api/contests")
      .then((r) => r.json())
      .then((d) => { if (d.contests) setContests(d.contests); })
      .catch(() => {});
  }, []);

  const getContestStatus = (c: Contest) => {
    const now = new Date();
    const start = new Date(c.startTime);
    const end = new Date(c.endTime);
    if (now < start) return { label: "Upcoming", color: "text-blue-400 bg-blue-500/10 border-blue-500/20" };
    if (now >= start && now <= end) return { label: "Running", color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" };
    return { label: "Ended", color: "text-text-muted bg-bg-elevated border-border-primary" };
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-6 space-y-6 animate-fade-in-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Contests</h1>
          <p className="text-sm text-text-muted mt-1">Compete and improve your skills</p>
        </div>
      </div>

      {contests.length === 0 ? (
        <EmptyState icon={Trophy} title="No Contests Yet" description="Check back later for upcoming contests." />
      ) : (
        <div className="grid gap-4">
          {contests.map((c) => {
            const status = getContestStatus(c);
            return (
              <div key={c.id} className="rounded-xl border border-border-primary bg-bg-card p-5 hover:border-accent-primary/30 transition-all group">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <h3 className="font-semibold group-hover:text-accent-secondary transition-colors">{c.title}</h3>
                      <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${status.color}`}>
                        {status.label}
                      </span>
                      {c.isPrivate && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">Private</span>
                      )}
                    </div>
                    {c.description && <p className="text-sm text-text-muted">{c.description}</p>}
                    <div className="flex items-center gap-4 text-xs text-text-muted">
                      <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {formatDate(c.startTime)} — {formatDate(c.endTime)}</span>
                      <span className="flex items-center gap-1"><BookOpen className="w-3.5 h-3.5" /> {c._count?.problems || 0} problems</span>
                      <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {c._count?.enrollments || 0} participants</span>
                      {c.instructor && <span>by {c.instructor.name}</span>}
                    </div>
                  </div>
                  <Link href={`/contests/${c.id}`}>
                    <Button variant="secondary" size="sm">View</Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
