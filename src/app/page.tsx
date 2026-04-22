import Link from "next/link";
import {
  Code2,
  Trophy,
  Users,
  Zap,
  ArrowRight,
  Shield,
  Globe,
  BarChart3,
  Swords,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="fixed top-0 w-full z-50 glass">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg gradient-primary flex items-center justify-center">
              <Swords className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight gradient-text">WeJudge</span>
          </Link>
          <nav className="hidden md:flex items-center gap-8">
            <Link href="/problems" className="text-sm text-text-secondary hover:text-text-primary transition-colors">
              Problems
            </Link>
            <Link href="/contests" className="text-sm text-text-secondary hover:text-text-primary transition-colors">
              Contests
            </Link>
            <Link href="/login" className="text-sm text-text-secondary hover:text-text-primary transition-colors">
              Sign In
            </Link>
            <Link
              href="/login"
              className="px-4 py-2 rounded-lg gradient-primary text-sm font-medium text-white hover:opacity-90 transition-opacity glow-sm"
            >
              Get Started
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative pt-32 pb-20 px-6 overflow-hidden">
        {/* Background effects */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-accent-primary/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-20 right-0 w-[400px] h-[400px] bg-purple-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-border-primary bg-bg-card text-xs font-medium text-text-secondary mb-8">
            <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
            Powered by Codeforces & LeetCode
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight leading-[1.1] mb-6">
            Your Institutional
            <br />
            <span className="gradient-text">Virtual Judge</span>
          </h1>
          <p className="text-lg md:text-xl text-text-secondary max-w-2xl mx-auto mb-10 leading-relaxed">
            Aggregate problems from top competitive programming platforms. Create contests,
            track progress, and build a culture of coding excellence at your institution.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl gradient-primary text-white font-semibold text-base hover:opacity-90 transition-opacity glow-md"
            >
              Start Coding <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              href="/problems"
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl border border-border-primary bg-bg-card text-text-primary font-semibold text-base hover:bg-bg-hover hover:border-accent-primary/30 transition-all"
            >
              Browse Problems
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Everything you need for
              <span className="gradient-text"> competitive programming</span>
            </h2>
            <p className="text-text-secondary max-w-xl mx-auto">
              A unified platform designed for institutions to train, compete, and excel.
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                icon: Globe,
                title: "Multi-OJ Aggregation",
                desc: "Scrape and solve problems from Codeforces, LeetCode, and more — all in one place.",
              },
              {
                icon: Code2,
                title: "In-Browser Code Editor",
                desc: "Full-featured Monaco editor with syntax highlighting, autocomplete, and multi-language support.",
              },
              {
                icon: Trophy,
                title: "Custom Contests",
                desc: "Instructors can create timed contests with curated problem sets for their classes.",
              },
              {
                icon: Zap,
                title: "Real-time Judging",
                desc: "Automated submission pipeline using a background worker queue and headless browser bots.",
              },
              {
                icon: BarChart3,
                title: "Progress Tracking",
                desc: "Activity heatmaps, solve rates, and performance analytics for every student.",
              },
              {
                icon: Shield,
                title: "Role-Based Access",
                desc: "Separate dashboards and permissions for Students, Instructors, and Admins.",
              },
            ].map((feature, i) => (
              <div
                key={i}
                className="group p-6 rounded-xl border border-border-primary bg-bg-card hover:border-accent-primary/30 hover:bg-bg-elevated transition-all duration-300"
              >
                <div className="w-10 h-10 rounded-lg bg-accent-primary/10 flex items-center justify-center mb-4 group-hover:bg-accent-primary/20 transition-colors">
                  <feature.icon className="w-5 h-5 text-accent-secondary" />
                </div>
                <h3 className="text-base font-semibold mb-2">{feature.title}</h3>
                <p className="text-sm text-text-muted leading-relaxed">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-20 px-6 border-t border-border-secondary">
        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { label: "Problems", value: "10,000+" },
              { label: "Online Judges", value: "2+" },
              { label: "Languages", value: "3" },
              { label: "Institutions", value: "∞" },
            ].map((stat, i) => (
              <div key={i}>
                <div className="text-3xl font-bold gradient-text mb-1">{stat.value}</div>
                <div className="text-sm text-text-muted">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border-secondary py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Swords className="w-5 h-5 text-accent-primary" />
            <span className="text-sm font-semibold">WeJudge</span>
          </div>
          <p className="text-xs text-text-muted">
            © {new Date().getFullYear()} WeJudge. Built for institutions that code.
          </p>
        </div>
      </footer>
    </div>
  );
}
