"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(true);
  const [studentName, setStudentName] = useState("Student");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    async function checkStudentSession() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          router.push("/student/login");
          return;
        }

        // Fetch student profile linked to this user
        const { data: student, error } = await supabase
          .from("students")
          .select("id, name, photo_url, status")
          .eq("user_id", user.id)
          .single();

        if (error || !student || student.status !== "active") {
          // If no active student record is linked, sign out and redirect
          await supabase.auth.signOut();
          router.push("/student/login");
          return;
        }

        setStudentName(student.name);
        setPhotoUrl(student.photo_url);

      } catch (err) {
        console.error("Student session verification error:", err);
      } finally {
        setLoading(false);
      }
    }

    // Skip verification for the login screen itself
    if (pathname === "/student/login") {
      setLoading(false);
    } else {
      checkStudentSession();
    }
  }, [router, pathname]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/student/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-sm">
          <span className="material-symbols-outlined text-secondary text-5xl animate-spin">progress_activity</span>
          <p className="text-sm text-on-surface-variant font-medium">Authenticating student portal...</p>
        </div>
      </div>
    );
  }

  // If on student login, just render page contents
  if (pathname === "/student/login") {
    return <>{children}</>;
  }

  const menuItems = [
    { name: "My Dashboard", path: "/student", icon: "dashboard" },
    { name: "My Profile", path: "/student/profile", icon: "person" },
    { name: "My Library", path: "/student/library", icon: "local_library" },
    { name: "Settings", path: "/student/settings", icon: "settings" },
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
          <span className="font-medium text-xs truncate max-w-[120px]">{studentName}</span>
          <div className="w-8 h-8 rounded-full bg-secondary-fixed text-secondary flex items-center justify-center font-bold overflow-hidden border border-white/10">
            {photoUrl ? (
              <img src={photoUrl} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              studentName.charAt(0).toUpperCase()
            )}
          </div>
        </div>
      </header>

      {/* Sidebar Overlay/Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="md:hidden fixed inset-0 bg-black/60 z-40 backdrop-blur-xs transition-opacity duration-300"
        />
      )}

      {/* Student Sidebar */}
      <aside
        className={`h-screen w-64 fixed left-0 top-0 bg-primary text-white/80 flex flex-col justify-between z-50 shadow-xl transition-transform duration-300 transform ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="flex flex-col">
          {/* Logo */}
          <div className="px-6 pt-8 pb-4 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <img src="/luna.logo.png" alt="LunaLib Logo" className="h-8 w-auto object-contain" />
              <div>
                <span className="font-bold text-white block text-sm leading-tight">LunaLib</span>
                <span className="text-[10px] text-on-primary-container">Student Portal</span>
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

          {/* Student Info */}
          <div className="px-6 py-4 flex items-center space-x-3 border-b border-white/5">
            <div className="w-10 h-10 rounded-full bg-secondary-fixed text-secondary flex items-center justify-center font-bold overflow-hidden border border-white/10">
              {photoUrl ? (
                <img src={photoUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                studentName.charAt(0).toUpperCase()
              )}
            </div>
            <div>
              <span className="font-bold text-white block text-sm leading-tight truncate w-36">{studentName}</span>
              <span className="text-[10px] text-on-primary-container">Active Student</span>
            </div>
          </div>

          {/* Navigation links */}
          <nav className="px-4 py-6 space-y-2">
            {menuItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <Link
                  key={item.name}
                  href={item.path}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? "bg-secondary text-white shadow-md font-semibold"
                      : "hover:bg-primary-container hover:text-white"
                  }`}
                >
                  <span className="material-symbols-outlined">{item.icon}</span>
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer log out */}
        <div className="p-6 border-t border-white/5">
          <button
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium text-red-400 hover:bg-red-500/10 transition-all"
          >
            <span className="material-symbols-outlined">logout</span>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Student dashboard content */}
      <main className="flex-1 pl-0 md:pl-64 min-h-screen bg-background pt-16 md:pt-0">
        <div className="p-md md:p-xl max-w-7xl mx-auto space-y-xl">
          {children}
        </div>
      </main>
    </div>
  );
}
