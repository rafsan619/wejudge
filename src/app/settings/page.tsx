"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function SettingsPage() {
  const [cfHandle, setCfHandle] = useState("");
  const [cfLogin, setCfLogin] = useState("");
  const [cfPassword, setCfPassword] = useState("");
  const [hasCookies, setHasCookies] = useState(false);
  const [sessionStatus, setSessionStatus] = useState("DISCONNECTED");
  const [lastVerifiedAt, setLastVerifiedAt] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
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
          setSessionStatus(data.user.cfSessionStatus || "DISCONNECTED");
          setLastVerifiedAt(data.user.cfLastVerifiedAt || null);
          setExpiresAt(data.user.cfExpiresAt || null);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleSaveHandle() {
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cfHandle: cfHandle || null,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(data.message);
        setMessageType("success");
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

  async function handleConnectCodeforces() {
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/codeforces/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          handleOrEmail: cfLogin,
          password: cfPassword,
          cfHandle: cfHandle || null,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setHasCookies(true);
        setSessionStatus(data.session?.status || "CONNECTED");
        setLastVerifiedAt(data.session?.lastVerifiedAt || null);
        setExpiresAt(data.session?.expiresAt || null);
        setCfPassword("");
        setMessage(data.message || "Codeforces connected.");
        setMessageType("success");
      } else {
        setMessage(data.error || "Failed to connect Codeforces");
        setMessageType("error");
      }
    } catch {
      setMessage("Network error");
      setMessageType("error");
    } finally {
      setSaving(false);
    }
  }

  async function handleRefreshSession() {
    setSaving(true);
    setMessage("");
    try {
      const res = await fetch("/api/codeforces/refresh", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setHasCookies(true);
        setSessionStatus(data.session?.status || "CONNECTED");
        setLastVerifiedAt(data.session?.lastVerifiedAt || null);
        setExpiresAt(data.session?.expiresAt || null);
        setMessage(data.message || "Codeforces session refreshed.");
        setMessageType("success");
      } else {
        setSessionStatus("EXPIRED");
        setMessage(data.error || "Failed to refresh Codeforces session");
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
        setSessionStatus("DISCONNECTED");
        setLastVerifiedAt(null);
        setExpiresAt(null);
        setMessage("Codeforces connection cleared.");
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
              Codeforces Login (handle/email)
              {hasCookies && (
                <span className="ml-2 text-xs px-2 py-0.5 rounded-full"
                  style={{ background: "rgba(0,255,136,0.2)", color: "var(--accent-primary)" }}>
                  ✓ Set
                </span>
              )}
            </label>
            <input
              type="text"
              value={cfLogin}
              onChange={(e) => setCfLogin(e.target.value)}
              placeholder="e.g. tourist or your@email.com"
              className="w-full px-4 py-3 rounded-xl border text-sm transition-colors focus:outline-none"
              style={{
                background: "var(--bg-tertiary)",
                borderColor: "var(--border-primary)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
              Codeforces Password (optional)
            </label>
            <input
              type="password"
              value={cfPassword}
              onChange={(e) => setCfPassword(e.target.value)}
              placeholder="Enter for full session login; leave empty for API-only link"
              className="w-full px-4 py-3 rounded-xl border text-sm transition-colors focus:outline-none"
              style={{
                background: "var(--bg-tertiary)",
                borderColor: "var(--border-primary)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          <div className="text-sm space-y-1" style={{ color: "var(--text-secondary)" }}>
            <div><strong>Session Status:</strong> {sessionStatus}</div>
            <div><strong>Last Verified:</strong> {lastVerifiedAt ? new Date(lastVerifiedAt).toLocaleString() : "Never"}</div>
            <div><strong>Expires Guess:</strong> {expiresAt ? new Date(expiresAt).toLocaleString() : "Unknown"}</div>
          </div>

          <div className="flex gap-3 flex-wrap">
            <button
              onClick={handleSaveHandle}
              disabled={saving}
              className="px-6 py-3 rounded-xl font-semibold text-sm transition-all cursor-pointer"
              style={{
                background: saving ? "var(--bg-tertiary)" : "var(--gradient-accent)",
                color: "var(--bg-primary)",
                opacity: saving ? 0.6 : 1,
              }}
            >
              {saving ? "Saving..." : "Save Handle"}
            </button>
            <button
              onClick={handleConnectCodeforces}
              disabled={saving || !cfLogin}
              className="px-6 py-3 rounded-xl font-semibold text-sm transition-all cursor-pointer border"
              style={{
                background: "rgba(0,255,136,0.15)",
                color: "var(--accent-primary)",
                borderColor: "rgba(0,255,136,0.3)",
                opacity: saving || !cfLogin ? 0.6 : 1,
              }}
            >
              Connect Codeforces
            </button>
            <button
              onClick={handleRefreshSession}
              disabled={saving || !hasCookies}
              className="px-6 py-3 rounded-xl font-semibold text-sm transition-all cursor-pointer border"
              style={{
                background: "rgba(80,180,255,0.15)",
                color: "#7ec8ff",
                borderColor: "rgba(80,180,255,0.3)",
                opacity: saving || !hasCookies ? 0.6 : 1,
              }}
            >
              Refresh Session
            </button>
            {hasCookies && (
              <button
                onClick={handleClearCookies}
                disabled={saving}
                className="px-6 py-3 rounded-xl font-semibold text-sm transition-all cursor-pointer border"
                style={{
                  background: "rgba(255,85,85,0.15)",
                  color: "#ff5555",
                  borderColor: "rgba(255,85,85,0.3)",
                  opacity: saving ? 0.6 : 1,
                }}
              >
                Disconnect
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
