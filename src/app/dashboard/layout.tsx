"use client";

import Sidebar from "@/components/Sidebar";
import { useState, useEffect } from "react";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [userRole, setUserRole] = useState<"STUDENT" | "INSTRUCTOR" | "ADMIN">("STUDENT");
  const [userName, setUserName] = useState("User");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.user) {
          setUserRole(d.user.role || "STUDENT");
          setUserName(d.user.name || "User");
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen">
      <Sidebar role={userRole} userName={userName} />
      <main className="transition-all duration-300 ml-64 min-h-screen p-6">
        {children}
      </main>
    </div>
  );
}
