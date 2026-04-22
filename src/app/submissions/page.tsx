"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Code2, ExternalLink, Search, Filter } from "lucide-react";
import { StatusBadge, EmptyState } from "@/components/ui/Cards";
import { formatDate } from "@/lib/utils";

export default function SubmissionsPage() {
  const [submissions, setSubmissions] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/submissions")
      .then((r) => r.json())
      .then((d) => { if (d.submissions) setSubmissions(d.submissions); })
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-6xl mx-auto py-8 px-6 space-y-6 animate-fade-in-up">
      <div>
        <h1 className="text-2xl font-bold">Submissions</h1>
        <p className="text-sm text-text-muted mt-1">All submission history</p>
      </div>

      <div className="rounded-xl border border-border-primary bg-bg-card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border-secondary text-left text-xs text-text-muted uppercase tracking-wider">
              <th className="p-4">Problem</th>
              <th className="p-4">User</th>
              <th className="p-4">Language</th>
              <th className="p-4">Verdict</th>
              <th className="p-4">Runtime</th>
              <th className="p-4">Memory</th>
              <th className="p-4">Submitted</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-secondary">
            {submissions.length === 0 ? (
              <tr><td colSpan={7}><EmptyState icon={Code2} title="No Submissions" description="Submit code from the arena to see results here." /></td></tr>
            ) : submissions.map((s) => (
              <tr key={s.id} className="hover:bg-bg-hover transition-colors">
                <td className="p-4">
                  <Link href={`/arena/${s.problemId}`} className="text-sm font-medium hover:text-accent-secondary transition-colors">
                    {s.problem?.title || "Problem"}
                  </Link>
                </td>
                <td className="p-4 text-sm text-text-secondary">{s.user?.name || "—"}</td>
                <td className="p-4 text-xs text-text-muted font-mono">{s.language}</td>
                <td className="p-4"><StatusBadge status={s.status} /></td>
                <td className="p-4 text-xs text-text-muted">{s.runtime || "—"}</td>
                <td className="p-4 text-xs text-text-muted">{s.memory || "—"}</td>
                <td className="p-4 text-xs text-text-muted">{formatDate(s.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
