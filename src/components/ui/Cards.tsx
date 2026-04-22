"use client";

import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: { value: number; positive: boolean };
  className?: string;
}

export function StatCard({ title, value, subtitle, icon: Icon, trend, className }: StatCardProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-border-primary bg-bg-card p-5 transition-all duration-300 hover:border-accent-primary/30 hover:shadow-lg hover:shadow-accent-glow/5 group",
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-sm text-text-muted font-medium">{title}</p>
          <p className="text-3xl font-bold tracking-tight">{value}</p>
          {subtitle && <p className="text-xs text-text-muted">{subtitle}</p>}
          {trend && (
            <p className={cn("text-xs font-medium", trend.positive ? "text-success" : "text-error")}>
              {trend.positive ? "+" : ""}{trend.value}% from last week
            </p>
          )}
        </div>
        <div className="p-2.5 rounded-lg bg-accent-primary/10 group-hover:bg-accent-primary/20 transition-colors">
          <Icon className="w-5 h-5 text-accent-secondary" />
        </div>
      </div>
      {/* Decorative gradient */}
      <div className="absolute -bottom-8 -right-8 w-24 h-24 rounded-full bg-accent-primary/5 group-hover:bg-accent-primary/10 transition-colors" />
    </div>
  );
}

interface StatusBadgeProps {
  status: string;
  size?: "sm" | "md";
}

export function StatusBadge({ status, size = "sm" }: StatusBadgeProps) {
  const sizeClasses = size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm";

  const getStatusClasses = () => {
    switch (status) {
      case "ACCEPTED":
        return "status-accepted";
      case "WRONG_ANSWER":
        return "status-wrong";
      case "TLE":
      case "MLE":
        return "status-tle";
      case "PENDING":
        return "status-pending";
      case "JUDGING":
        return "status-judging";
      default:
        return "status-pending";
    }
  };

  const getDisplayText = () => {
    switch (status) {
      case "ACCEPTED":
        return "Accepted";
      case "WRONG_ANSWER":
        return "Wrong Answer";
      case "TLE":
        return "Time Limit";
      case "MLE":
        return "Memory Limit";
      case "PENDING":
        return "Pending";
      case "JUDGING":
        return "Judging...";
      case "RUNTIME_ERROR":
        return "Runtime Error";
      case "COMPILATION_ERROR":
        return "Compile Error";
      default:
        return status;
    }
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-medium",
        sizeClasses,
        getStatusClasses()
      )}
    >
      {status === "JUDGING" && <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse-dot" />}
      {status === "ACCEPTED" && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
      {getDisplayText()}
    </span>
  );
}

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="p-4 rounded-2xl bg-bg-elevated border border-border-primary mb-4">
        <Icon className="w-8 h-8 text-text-muted" />
      </div>
      <h3 className="text-lg font-semibold mb-1">{title}</h3>
      <p className="text-sm text-text-muted max-w-sm mb-4">{description}</p>
      {action}
    </div>
  );
}
