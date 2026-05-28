"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(true);
  const [libraryName, setLibraryName] = useState("LunaLib");
  const [libraryId, setLibraryId] = useState<string | null>(null);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Skip redirect check for the onboarding page itself
  const isOnboardingPage = pathname === "/dashboard/onboarding";

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    async function checkOwnerSession() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          router.push("/login");
          return;
        }

        // 1. Fetch owner profile
        const { data: owner, error: ownerErr } = await supabase
          .from("library_owners")
          .select("id")
          .eq("user_id", user.id)
          .single();

        if (ownerErr || !owner) {
          if (!isOnboardingPage) {
            router.push("/dashboard/onboarding");
          }
          return;
        }

        // 2. Fetch library details
        const { data: library, error: libErr } = await supabase
          .from("libraries")
          .select("id, name")
          .eq("owner_id", owner.id)
          .single();

        if (libErr || !library) {
          if (!isOnboardingPage) {
            router.push("/dashboard/onboarding");
          }
          return;
        }

        setLibraryName(library.name);
        setLibraryId(library.id);

        // Fetch pending requests count
        const { count, error: countErr } = await supabase
          .from("students")
          .select("*", { count: "exact", head: true })
          .eq("library_id", library.id)
          .eq("status", "suspended");

        if (!countErr && count !== null) {
          setPendingRequestsCount(count);
        }

        if (isOnboardingPage) {
          // If already onboarded, redirect away from onboarding
          router.push("/dashboard");
        }
      } catch (err) {
        console.error("Dashboard session check error:", err);
      } finally {
        setLoading(false);
      }
    }

    checkOwnerSession();
  }, [router, pathname, isOnboardingPage]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-sm">
          <span className="material-symbols-outlined text-secondary text-5xl animate-spin">progress_activity</span>
          <p className="text-sm text-on-surface-variant font-medium">Loading session...</p>
        </div>
      </div>
    );
  }

  // If on onboarding, render just the content without the sidebar
  if (isOnboardingPage) {
    return <>{children}</>;
  }

  const menuItems = [
    { name: "Overview", path: "/dashboard", icon: "dashboard" },
    { name: "Seat Management", path: "/dashboard/seats", icon: "event_seat" },
    { name: "Students Directory", path: "/dashboard/students", icon: "group" },
    { name: "Attendance System", path: "/dashboard/attendance", icon: "qr_code_scanner" },
    { name: "Requests", path: "/dashboard/requests", icon: "pending_actions" },
    { name: "Fees & Payments", path: "/dashboard/fees", icon: "payments" },
    { name: "Notice Board", path: "/dashboard/notices", icon: "campaign" },
    { name: "Billing & Plan", path: "/dashboard/billing", icon: "credit_card" },
    { name: "Settings", path: "/dashboard/settings", icon: "settings" },
  ];

  return (
    <div className="bg-background min-h-screen flex flex-col md:flex-row text-on-background">
      {/* Mobile Top Bar */}
      <header className="md:hidden fixed top-0 left-0 right-0 h-16 bg-primary text-white flex items-center justify-between px-6 z-30 shadow-md">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-1 -ml-1 hover:bg-white/10 rounded-lg focus:outline-none transition-colors"
          >
            <span className="material-symbols-outlined text-2xl">menu</span>
          </button>
          <div className="flex items-center space-x-2">
            <img src="/luna.logo.png" alt="LunaLib Logo" className="h-6 w-auto object-contain" />
            <span className="font-bold text-sm tracking-wide">LunaLib</span>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <span className="font-medium text-xs truncate max-w-[150px]">{libraryName}</span>
          {pendingRequestsCount > 0 && (
            <div className="flex items-center justify-center w-5 h-5 bg-error text-white text-[10px] font-bold rounded-full shadow-sm">
              {pendingRequestsCount > 99 ? "99+" : pendingRequestsCount}
            </div>
          )}
        </div>
      </header>

      {/* Sidebar Overlay/Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="md:hidden fixed inset-0 bg-black/60 z-40 backdrop-blur-xs transition-opacity duration-300"
        />
      )}

      {/* Side Navigation Bar */}
      <aside
        className={`h-screen w-64 fixed left-0 top-0 bg-primary text-white/80 flex flex-col justify-between z-50 shadow-xl transition-transform duration-300 transform ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="flex flex-col">
          {/* Logo / Library Name */}
          <div className="px-6 py-8 flex items-center justify-between border-b border-white/5">
            <div className="flex items-center space-x-3">
              <img src="/luna.logo.png" alt="LunaLib Logo" className="h-8 w-auto object-contain" />
              <div>
                <span className="font-bold text-white block text-sm leading-tight truncate w-32">{libraryName}</span>
                <span className="text-[10px] text-on-primary-container">Owner Dashboard</span>
              </div>
            </div>
            {/* Mobile close button */}
            <button
              onClick={() => setSidebarOpen(false)}
              className="md:hidden p-1 hover:bg-white/10 rounded-lg text-white/60 hover:text-white transition-colors"
            >
              <span className="material-symbols-outlined text-xl">close</span>
            </button>
          </div>

          {/* Nav Items */}
          <nav className="px-4 py-6 space-y-2 flex-1">
            {menuItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <Link
                  key={item.name}
                  href={item.path}
                  className={`flex items-center justify-between px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? "bg-secondary text-white shadow-md font-semibold"
                      : "hover:bg-primary-container hover:text-white"
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <span className="material-symbols-outlined">{item.icon}</span>
                    <span>{item.name}</span>
                  </div>
                  {item.name === "Requests" && pendingRequestsCount > 0 && (
                    <div className="flex items-center justify-center w-5 h-5 bg-error text-white text-[10px] font-bold rounded-full shadow-sm animate-pulse">
                      {pendingRequestsCount > 99 ? "99+" : pendingRequestsCount}
                    </div>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer info & Logout */}
        <div className="p-6 border-t border-white/5 space-y-md">
          <button
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium text-error hover:bg-error-container/10 transition-all"
          >
            <span className="material-symbols-outlined">logout</span>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 pl-0 md:pl-64 min-h-screen bg-background pt-16 md:pt-0">
        <div className="p-md md:p-xl max-w-7xl mx-auto space-y-xl">
          {children}
        </div>
      </main>
    </div>
  );
}
