"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function SettingsPage() {
  const [cfHandle, setCfHandle] = useState("");
  const [cfCookies, setCfCookies] = useState("");
  const [hasCookies, setHasCookies] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "">("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        if (data.user) {
          setCfHandle(data.user.cfHandle || "");
          setHasCookies(data.user.hasCfCookies || false);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleSave() {
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cfHandle: cfHandle || null,
          ...(cfCookies ? { cfCookies } : {}),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(data.message);
        setMessageType("success");
        if (cfCookies) {
          setHasCookies(true);
          setCfCookies(""); // Clear from form for security
        }
      } else {
        setMessage(data.error || "Failed to save");
        setMessageType("error");
      }
    } catch {
      setMessage("Network error");
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  }

  async function handleClearCookies() {
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cfCookies: null }),
      });
      if (res.ok) {
        setHasCookies(false);
        setMessage("Codeforces cookies cleared.");
        setMessageType("success");
      }
    } catch {
      setMessage("Failed to clear cookies");
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center"
        style={{ background: "var(--bg-primary)" }}>
        <div className="text-lg" style={{ color: "var(--text-secondary)" }}>
          Loading settings...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--bg-primary)", color: "var(--text-primary)" }}>
      {/* Header */}
      <header
        className="sticky top-0 z-50 border-b"
        style={{
          background: "rgba(10, 10, 20, 0.85)",
          backdropFilter: "blur(16px)",
          borderColor: "var(--border-primary)",
        }}
      >
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center gap-4">
          <Link
            href="/dashboard/student"
            className="text-sm px-3 py-1.5 rounded-lg transition-colors"
            style={{
              background: "var(--bg-tertiary)",
              color: "var(--text-secondary)",
            }}
          >
            ← Back
          </Link>
          <h1 className="text-xl font-bold"
            style={{ background: "var(--gradient-accent)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            ⚙ Settings
          </h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8 space-y-8">
        {/* Message */}
        {message && (
          <div
            className="p-4 rounded-xl border text-sm"
            style={{
              background: messageType === "success" ? "rgba(0,255,136,0.1)" : "rgba(255,85,85,0.1)",
              borderColor: messageType === "success" ? "rgba(0,255,136,0.3)" : "rgba(255,85,85,0.3)",
              color: messageType === "success" ? "var(--accent-primary)" : "#ff5555",
            }}
          >
            {message}
          </div>
        )}

        {/* Codeforces Link Section */}
        <section
          className="rounded-2xl border p-6 space-y-6"
          style={{
            background: "var(--bg-secondary)",
            borderColor: "var(--border-primary)",
          }}
        >
          <div>
            <h2 className="text-lg font-semibold mb-1">🔗 Link Codeforces Account</h2>
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              Connect your Codeforces account to enable problem scraping and future submission tracking.
            </p>
          </div>

          {/* CF Handle */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
              Codeforces Handle
            </label>
            <input
              type="text"
              value={cfHandle}
              onChange={(e) => setCfHandle(e.target.value)}
              placeholder="e.g. tourist"
              className="w-full px-4 py-3 rounded-xl border text-sm transition-colors focus:outline-none"
              style={{
                background: "var(--bg-tertiary)",
                borderColor: "var(--border-primary)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          {/* CF Session Cookie */}
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
              Codeforces JSESSIONID Cookie
              {hasCookies && (
                <span className="ml-2 text-xs px-2 py-0.5 rounded-full"
                  style={{ background: "rgba(0,255,136,0.2)", color: "var(--accent-primary)" }}>
                  ✓ Set
                </span>
              )}
            </label>
            <input
              type="password"
              value={cfCookies}
              onChange={(e) => setCfCookies(e.target.value)}
              placeholder={hasCookies ? "••••••• (already set — paste new to replace)" : "Paste your JSESSIONID here"}
              className="w-full px-4 py-3 rounded-xl border text-sm transition-colors focus:outline-none"
              style={{
                background: "var(--bg-tertiary)",
                borderColor: "var(--border-primary)",
                color: "var(--text-primary)",
              }}
            />
            {hasCookies && (
              <button
                onClick={handleClearCookies}
                disabled={saving}
                className="mt-2 text-xs px-3 py-1 rounded-lg transition-colors cursor-pointer"
                style={{
                  background: "rgba(255,85,85,0.15)",
                  color: "#ff5555",
                  border: "1px solid rgba(255,85,85,0.3)",
                }}
              >
                Clear cookies
              </button>
            )}
          </div>

          {/* How to get cookies */}
          <details className="text-sm" style={{ color: "var(--text-secondary)" }}>
            <summary className="cursor-pointer font-medium mb-3" style={{ color: "var(--accent-secondary)" }}>
              📋 How to get your JSESSIONID
            </summary>
            <ol className="list-decimal ml-5 space-y-2 mt-2">
              <li>Log in to <a href="https://codeforces.com" target="_blank" className="underline" style={{ color: "var(--accent-primary)" }}>codeforces.com</a></li>
              <li>Open <strong>DevTools</strong> (press <kbd className="px-1 rounded" style={{ background: "var(--bg-tertiary)" }}>F12</kbd>)</li>
              <li>Go to <strong>Application</strong> tab → <strong>Cookies</strong> → <code className="px-1 rounded" style={{ background: "var(--bg-tertiary)" }}>codeforces.com</code></li>
              <li>Find the cookie named <code className="px-1 rounded" style={{ background: "var(--bg-tertiary)" }}>JSESSIONID</code></li>
              <li>Copy the <strong>Value</strong> and paste it above</li>
            </ol>
            <div
              className="mt-3 p-3 rounded-lg border"
              style={{
                background: "rgba(255,200,50,0.08)",
                borderColor: "rgba(255,200,50,0.2)",
                color: "var(--text-secondary)",
              }}
            >
              ⚠️ <strong>Note:</strong> Sessions expire periodically. If scraping stops working, paste a fresh JSESSIONID.
            </div>
          </details>

          <button
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-3 rounded-xl font-semibold text-sm transition-all cursor-pointer"
            style={{
              background: saving ? "var(--bg-tertiary)" : "var(--gradient-accent)",
              color: "var(--bg-primary)",
              opacity: saving ? 0.6 : 1,
            }}
          >
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </section>
      </main>
    </div>
  );
}
