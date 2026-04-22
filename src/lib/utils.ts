import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getStatusColor(status: string): string {
  switch (status) {
    case "ACCEPTED":
      return "text-emerald-400";
    case "WRONG_ANSWER":
      return "text-red-400";
    case "TLE":
    case "MLE":
      return "text-amber-400";
    case "PENDING":
      return "text-slate-400";
    case "JUDGING":
      return "text-blue-400";
    case "RUNTIME_ERROR":
    case "COMPILATION_ERROR":
      return "text-orange-400";
    default:
      return "text-slate-400";
  }
}

export function getStatusBgColor(status: string): string {
  switch (status) {
    case "ACCEPTED":
      return "bg-emerald-500/10 border-emerald-500/20";
    case "WRONG_ANSWER":
      return "bg-red-500/10 border-red-500/20";
    case "TLE":
    case "MLE":
      return "bg-amber-500/10 border-amber-500/20";
    case "PENDING":
      return "bg-slate-500/10 border-slate-500/20";
    case "JUDGING":
      return "bg-blue-500/10 border-blue-500/20";
    default:
      return "bg-slate-500/10 border-slate-500/20";
  }
}

export function getLanguageLabel(lang: string): string {
  switch (lang) {
    case "cpp":
      return "C++ 17";
    case "python":
      return "Python 3";
    case "java":
      return "Java 17";
    default:
      return lang;
  }
}
