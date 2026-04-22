"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Code2,
  Trophy,
  Users,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Swords,
  BookOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

interface SidebarProps {
  role: "STUDENT" | "INSTRUCTOR" | "ADMIN";
  userName?: string;
}

const studentLinks = [
  { href: "/dashboard/student", label: "Dashboard", icon: LayoutDashboard },
  { href: "/problems", label: "Problems", icon: BookOpen },
  { href: "/contests", label: "Contests", icon: Trophy },
  { href: "/submissions", label: "My Submissions", icon: Code2 },
];

const instructorLinks = [
  { href: "/dashboard/instructor", label: "Dashboard", icon: LayoutDashboard },
  { href: "/problems", label: "Problems", icon: BookOpen },
  { href: "/contests", label: "Contests", icon: Trophy },
  { href: "/submissions", label: "Submissions", icon: Code2 },
  { href: "/students", label: "Students", icon: Users },
];

const adminLinks = [
  { href: "/dashboard/instructor", label: "Dashboard", icon: LayoutDashboard },
  { href: "/problems", label: "Problems", icon: BookOpen },
  { href: "/contests", label: "Contests", icon: Trophy },
  { href: "/submissions", label: "All Submissions", icon: Code2 },
  { href: "/students", label: "Users", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar({ role, userName }: SidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const links =
    role === "ADMIN"
      ? adminLinks
      : role === "INSTRUCTOR"
      ? instructorLinks
      : studentLinks;

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-screen flex flex-col transition-all duration-300 ease-in-out",
        "bg-bg-secondary border-r border-border-primary",
        collapsed ? "w-[72px]" : "w-64"
      )}
    >
      {/* Logo */}
      <div className="flex items-center h-16 px-4 border-b border-border-primary">
        <Link href="/" className="flex items-center gap-3 overflow-hidden">
          <div className="w-9 h-9 rounded-lg gradient-primary flex items-center justify-center flex-shrink-0">
            <Swords className="w-5 h-5 text-white" />
          </div>
          {!collapsed && (
            <span className="text-lg font-bold tracking-tight gradient-text whitespace-nowrap">
              WeJudge
            </span>
          )}
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {links.map((link) => {
          const isActive = pathname === link.href || pathname.startsWith(link.href + "/");
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-accent-primary/10 text-accent-secondary border border-accent-primary/20"
                  : "text-text-secondary hover:text-text-primary hover:bg-bg-hover"
              )}
              title={collapsed ? link.label : undefined}
            >
              <link.icon className={cn("w-5 h-5 flex-shrink-0", isActive && "text-accent-primary")} />
              {!collapsed && <span>{link.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="border-t border-border-primary p-3 space-y-2">
        {/* User info */}
        <div className={cn("flex items-center gap-3 px-3 py-2 rounded-lg", !collapsed && "bg-bg-card")}>
          <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center flex-shrink-0 text-xs font-bold text-white">
            {userName?.charAt(0)?.toUpperCase() || "U"}
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{userName || "User"}</p>
              <p className="text-xs text-text-muted capitalize">{role.toLowerCase()}</p>
            </div>
          )}
        </div>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center justify-center w-full py-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-bg-hover transition-colors"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>
    </aside>
  );
}
