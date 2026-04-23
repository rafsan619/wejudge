"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Swords, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/FormElements";
import { Input } from "@/components/ui/FormElements";

export default function LoginPage() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "STUDENT",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      if (isRegister) {
        // Register
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Registration failed");
        const role = data?.user?.role;
        if (role === "INSTRUCTOR" || role === "ADMIN") {
          router.push("/dashboard/instructor");
        } else {
          router.push("/dashboard/student");
        }
        return;
      }

      // Login via credentials
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email, password: form.password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");

      // Redirect based on role
      if (data.role === "INSTRUCTOR" || data.role === "ADMIN") {
        router.push("/dashboard/instructor");
      } else {
        router.push("/dashboard/student");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
      {/* Background */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-accent-primary/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative">
        {/* Logo */}
        <Link href="/" className="flex items-center justify-center gap-3 mb-8">
          <div className="w-11 h-11 rounded-xl gradient-primary flex items-center justify-center">
            <Swords className="w-6 h-6 text-white" />
          </div>
          <span className="text-2xl font-bold gradient-text">WeJudge</span>
        </Link>

        {/* Card */}
        <div className="rounded-2xl border border-border-primary bg-bg-card p-8">
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold mb-1">
              {isRegister ? "Create Account" : "Welcome Back"}
            </h1>
            <p className="text-sm text-text-muted">
              {isRegister
                ? "Sign up to start solving problems"
                : "Sign in to continue your practice"}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-sm text-red-400">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <Input
                label="Full Name"
                placeholder="John Doe"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            )}

            <Input
              label="Email"
              type="email"
              placeholder="you@university.edu"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />

            <div className="relative">
              <Input
                label="Password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-[34px] text-text-muted hover:text-text-primary transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {isRegister && (
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-text-secondary">Role</label>
                <select
                  className="w-full px-3 py-2 rounded-lg bg-bg-elevated border border-border-primary text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent-primary/50"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  <option value="STUDENT">Student</option>
                  <option value="INSTRUCTOR">Instructor</option>
                </select>
              </div>
            )}

            <Button type="submit" className="w-full" size="lg" loading={loading}>
              {isRegister ? "Create Account" : "Sign In"}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
              }}
              className="text-sm text-text-muted hover:text-accent-secondary transition-colors"
            >
              {isRegister
                ? "Already have an account? Sign in"
                : "Don't have an account? Sign up"}
            </button>
          </div>
        </div>

        {/* Quick access for demo */}
        <div className="mt-4 p-4 rounded-xl border border-border-secondary bg-bg-secondary">
          <p className="text-xs text-text-muted text-center mb-3">Quick Demo Access</p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "Student", email: "student@demo.com" },
              { label: "Instructor", email: "instructor@demo.com" },
              { label: "Admin", email: "admin@demo.com" },
            ].map((demo) => (
              <button
                key={demo.label}
                onClick={() => setForm({ ...form, email: demo.email, password: "demo123" })}
                className="px-2 py-1.5 rounded-lg border border-border-primary bg-bg-card text-xs text-text-secondary hover:text-text-primary hover:border-accent-primary/30 transition-all"
              >
                {demo.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
