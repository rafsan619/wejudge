"use client";

import { useState, useEffect, use } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Play, Send, ChevronLeft, Clock, HardDrive,
  ExternalLink, CheckCircle, XCircle, Loader2,
  Copy, Check,
} from "lucide-react";
import { Button } from "@/components/ui/FormElements";
import { StatusBadge } from "@/components/ui/Cards";
import { formatDate } from "@/lib/utils";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), { ssr: false });

interface Problem {
  id: string; title: string; externalOj: string; externalUrl: string;
  description: string; timeLimit?: string; memoryLimit?: string;
  sampleInputs: string[]; sampleOutputs: string[];
  difficulty?: string; tags: string[];
}

interface Submission {
  id: string; status: string; language: string; runtime?: string;
  memory?: string; createdAt: string;
}

const defaultCode: Record<string, string> = {
  cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios_base::sync_with_stdio(false);\n    cin.tie(NULL);\n    \n    // Your code here\n    \n    return 0;\n}\n`,
  python: `import sys\ninput = sys.stdin.readline\n\ndef solve():\n    # Your code here\n    pass\n\nsolve()\n`,
  java: `import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Your code here\n    }\n}\n`,
};

const languageMap: Record<string, string> = {
  cpp: "cpp",
  python: "python",
  java: "java",
};

export default function ArenaPage({ params }: { params: Promise<{ problemId: string }> }) {
  const { problemId } = use(params);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [code, setCode] = useState(defaultCode.cpp);
  const [language, setLanguage] = useState("cpp");
  const [submitting, setSubmitting] = useState(false);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [activeTab, setActiveTab] = useState<"description" | "submissions">("description");
  const [copied, setCopied] = useState<number | null>(null);

  useEffect(() => {
    fetch(`/api/problems/${problemId}`)
      .then((r) => r.json())
      .then((d) => { if (d.problem) setProblem(d.problem); })
      .catch(() => {});

    fetch(`/api/submissions?problemId=${problemId}`)
      .then((r) => r.json())
      .then((d) => { if (d.submissions) setSubmissions(d.submissions); })
      .catch(() => {});
  }, [problemId]);

  const handleLanguageChange = (lang: string) => {
    setLanguage(lang);
    setCode(defaultCode[lang] || "");
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problemId, code, language }),
      });
      const data = await res.json();
      if (res.ok && data.submission) {
        setSubmissions((prev) => [data.submission, ...prev]);
        setActiveTab("submissions");
      }
    } catch {} finally {
      setSubmitting(false);
    }
  };

  const copyToClipboard = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopied(idx);
    setTimeout(() => setCopied(null), 2000);
  };

  if (!problem) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-accent-primary" />
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col">
      {/* Top bar */}
      <div className="h-12 flex items-center justify-between px-4 border-b border-border-primary bg-bg-secondary flex-shrink-0">
        <div className="flex items-center gap-3">
          <Link href="/problems" className="text-text-muted hover:text-text-primary transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-sm font-semibold truncate max-w-md">{problem.title}</h1>
          <span className="text-xs px-2 py-0.5 rounded-full bg-bg-elevated border border-border-primary text-text-muted">
            {problem.externalOj}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <a href={problem.externalUrl} target="_blank" rel="noopener noreferrer"
            className="text-text-muted hover:text-text-primary transition-colors p-1">
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>

      {/* Main content - split view */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left pane - Problem */}
        <div className="w-1/2 border-r border-border-primary flex flex-col overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-border-secondary bg-bg-secondary">
            <button onClick={() => setActiveTab("description")}
              className={`px-4 py-2.5 text-xs font-medium transition-colors ${activeTab === "description" ? "text-accent-secondary border-b-2 border-accent-primary" : "text-text-muted hover:text-text-primary"}`}>
              Description
            </button>
            <button onClick={() => setActiveTab("submissions")}
              className={`px-4 py-2.5 text-xs font-medium transition-colors ${activeTab === "submissions" ? "text-accent-secondary border-b-2 border-accent-primary" : "text-text-muted hover:text-text-primary"}`}>
              Submissions ({submissions.length})
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            {activeTab === "description" ? (
              <div className="space-y-5">
                {/* Meta */}
                <div className="flex items-center gap-4 text-xs text-text-muted">
                  {problem.timeLimit && (
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {problem.timeLimit}</span>
                  )}
                  {problem.memoryLimit && (
                    <span className="flex items-center gap-1"><HardDrive className="w-3.5 h-3.5" /> {problem.memoryLimit}</span>
                  )}
                  {problem.difficulty && (
                    <span className="font-medium">{problem.difficulty}</span>
                  )}
                </div>

                {/* Tags */}
                {problem.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {problem.tags.map((t, i) => (
                      <span key={i} className="text-xs px-2 py-0.5 rounded-full bg-accent-primary/10 text-accent-secondary border border-accent-primary/20">
                        {t}
                      </span>
                    ))}
                  </div>
                )}

                {/* Description */}
                <div className="prose prose-invert prose-sm max-w-none text-text-secondary leading-relaxed whitespace-pre-wrap">
                  {problem.description}
                </div>

                {/* Samples */}
                {problem.sampleInputs.map((input, i) => (
                  <div key={i} className="space-y-2">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-text-muted">Sample Input {i + 1}</span>
                        <button onClick={() => copyToClipboard(input, i)} className="text-text-muted hover:text-text-primary transition-colors">
                          {copied === i ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <pre className="p-3 rounded-lg bg-bg-elevated border border-border-secondary text-xs font-mono text-text-primary overflow-x-auto">
                        {input}
                      </pre>
                    </div>
                    {problem.sampleOutputs[i] && (
                      <div>
                        <span className="text-xs font-medium text-text-muted mb-1 block">Sample Output {i + 1}</span>
                        <pre className="p-3 rounded-lg bg-bg-elevated border border-border-secondary text-xs font-mono text-text-primary overflow-x-auto">
                          {problem.sampleOutputs[i]}
                        </pre>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {submissions.length === 0 ? (
                  <p className="text-sm text-text-muted text-center py-8">No submissions yet</p>
                ) : submissions.map((s) => (
                  <div key={s.id} className="flex items-center justify-between p-3 rounded-lg bg-bg-elevated border border-border-secondary">
                    <div className="flex items-center gap-3">
                      <StatusBadge status={s.status} />
                      <span className="text-xs text-text-muted">{s.language}</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-text-muted">
                      {s.runtime && <span>{s.runtime}</span>}
                      {s.memory && <span>{s.memory}</span>}
                      <span>{formatDate(s.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right pane - Editor */}
        <div className="w-1/2 flex flex-col">
          {/* Editor toolbar */}
          <div className="flex items-center justify-between px-4 py-2 border-b border-border-secondary bg-bg-secondary">
            <select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-bg-elevated border border-border-primary text-xs text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-primary/50"
            >
              <option value="cpp">C++ 17</option>
              <option value="python">Python 3</option>
              <option value="java">Java 17</option>
            </select>
            <Button size="sm" onClick={handleSubmit} loading={submitting}>
              <Send className="w-3.5 h-3.5" /> Submit Code
            </Button>
          </div>

          {/* Monaco Editor */}
          <div className="flex-1">
            <MonacoEditor
              height="100%"
              language={languageMap[language]}
              value={code}
              onChange={(val) => setCode(val || "")}
              theme="vs-dark"
              options={{
                fontSize: 14,
                fontFamily: "'JetBrains Mono', monospace",
                minimap: { enabled: false },
                padding: { top: 16, bottom: 16 },
                scrollBeyondLastLine: false,
                smoothScrolling: true,
                cursorBlinking: "smooth",
                cursorSmoothCaretAnimation: "on",
                renderLineHighlight: "all",
                lineNumbers: "on",
                bracketPairColorization: { enabled: true },
                formatOnPaste: true,
                tabSize: 4,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
