"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

interface DashboardStats {
  totalStudents: number;
  totalSeats: number;
  occupiedSeats: number;
  todayAttendance: number;
  totalCollected: number;
  pendingDues: number;
}

export default function DashboardOverview() {
  const [stats, setStats] = useState<DashboardStats>({
    totalStudents: 0,
    totalSeats: 0,
    occupiedSeats: 0,
    todayAttendance: 0,
    totalCollected: 0,
    pendingDues: 0,
  });
  const [loading, setLoading] = useState(true);
  const [recentDues, setRecentDues] = useState<any[]>([]);

  useEffect(() => {
    async function fetchDashboardStats() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Get library
        const { data: owner } = await supabase
          .from("library_owners")
          .select("id")
          .eq("user_id", user.id)
          .single();

        if (!owner) return;

        const { data: library } = await supabase
          .from("libraries")
          .select("id")
          .eq("owner_id", owner.id)
          .single();

        if (!library) return;

        const libId = library.id;

        // Query Stats
        // 1. Total Active Students
        const { count: studentCount } = await supabase
          .from("students")
          .select("id", { count: "exact", head: true })
          .eq("library_id", libId)
          .eq("status", "active");

        // 2. Seats stats
        const { data: seats } = await supabase
          .from("seats")
          .select("status")
          .eq("library_id", libId);

        const totalSeats = seats?.length || 0;
        const occupiedSeats = seats?.filter(s => s.status === "occupied").length || 0;

        // 3. Today's Attendance Checkins
        const todayStr = new Date().toISOString().split("T")[0];
        const { count: attendanceCount } = await supabase
          .from("attendance")
          .select("id", { count: "exact", head: true })
          .eq("library_id", libId)
          .eq("date", todayStr);

        // 4. Fee sums
        const { data: fees } = await supabase
          .from("fee_records")
          .select("amount, status, due_date, students(name, phone)")
          .eq("library_id", libId);

        const totalCollected = fees
          ?.filter(f => f.status === "paid")
          .reduce((sum, f) => sum + Number(f.amount), 0) || 0;

        const pendingDues = fees
          ?.filter(f => f.status === "unpaid")
          .reduce((sum, f) => sum + Number(f.amount), 0) || 0;

        setStats({
          totalStudents: studentCount || 0,
          totalSeats,
          occupiedSeats,
          todayAttendance: attendanceCount || 0,
          totalCollected,
          pendingDues,
        });

        // Recent unpaid dues list
        const unpaid = fees
          ?.filter(f => f.status === "unpaid")
          .slice(0, 5) || [];
        setRecentDues(unpaid);

      } catch (err) {
        console.error("Error loading overview stats:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardStats();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <span className="material-symbols-outlined text-secondary text-5xl animate-spin">progress_activity</span>
      </div>
    );
  }

  const cards = [
    { title: "Total Active Students", val: stats.totalStudents, icon: "group", desc: "Currently registered in space" },
    { title: "Seat Occupancy", val: `${stats.occupiedSeats}/${stats.totalSeats}`, icon: "event_seat", desc: `${stats.totalSeats ? Math.round((stats.occupiedSeats / stats.totalSeats) * 100) : 0}% capacity filled` },
    { title: "Checked In Today", val: stats.todayAttendance, icon: "how_to_reg", desc: "Live active attendees" },
    { title: "Collected (UPI/Cash)", val: `₹${stats.totalCollected.toLocaleString("en-IN")}`, icon: "currency_rupee", desc: `Pending dues: ₹${stats.pendingDues.toLocaleString("en-IN")}` },
  ];

  return (
    <div className="space-y-xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-primary">Overview</h1>
        <p className="text-sm text-on-surface-variant">Real-time status of your reading room space.</p>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-lg">
        {cards.map((c, i) => (
          <div key={i} className="bg-white p-lg rounded-xl border border-outline-variant/30 shadow-sm flex items-center justify-between group hover:shadow-md transition-all">
            <div className="space-y-xs">
              <span className="text-xs font-semibold text-on-surface-variant block uppercase tracking-wider">{c.title}</span>
              <span className="text-2xl font-bold text-primary block">{c.val}</span>
              <span className="text-xs text-on-surface-variant block">{c.desc}</span>
            </div>
            <div className="w-12 h-12 rounded-lg bg-surface-container flex items-center justify-center text-secondary group-hover:bg-secondary group-hover:text-white transition-all">
              <span className="material-symbols-outlined text-2xl">{c.icon}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Dashboard main layout columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg">
        {/* Recent Dues / Alerts */}
        <div className="lg:col-span-8 bg-white p-lg rounded-xl border border-outline-variant/30 shadow-sm space-y-md">
          <div className="flex justify-between items-center border-b border-outline-variant/30 pb-sm">
            <h2 className="text-lg font-bold text-primary">Overdue Payment Alerts</h2>
            <Link href="/dashboard/fees" className="text-xs font-semibold text-secondary hover:underline">View All Fees</Link>
          </div>
          {recentDues.length === 0 ? (
            <div className="py-xl text-center text-on-surface-variant space-y-xs">
              <span className="material-symbols-outlined text-4xl">check_circle</span>
              <p className="text-sm font-semibold">No pending overdue alerts. Great job!</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-surface-container-low text-on-surface-variant font-semibold">
                    <th className="p-sm">Student</th>
                    <th className="p-sm">Due Date</th>
                    <th className="p-sm">Amount</th>
                    <th className="p-sm">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {recentDues.map((due, idx) => (
                    <tr key={idx} className="hover:bg-surface-container-low/30">
                      <td className="p-sm">
                        <div>
                          <p className="font-bold text-primary">{due.students?.name}</p>
                          <p className="text-xs text-on-surface-variant">{due.students?.phone}</p>
                        </div>
                      </td>
                      <td className="p-sm text-on-surface-variant">{new Date(due.due_date).toLocaleDateString("en-IN")}</td>
                      <td className="p-sm font-bold text-error">₹{due.amount}</td>
                      <td className="p-sm">
                        <Link 
                          href={`https://wa.me/${due.students?.phone}?text=Hi%20${due.students?.name},%20this%20is%20a%20friendly%20reminder%20that%20your%20library%20fee%20of%20INR%20${due.amount}%20is%20due.`}
                          target="_blank"
                          className="bg-green-500 hover:bg-green-600 text-white px-md py-1 rounded text-xs font-semibold inline-flex items-center gap-xs"
                        >
                          <span className="material-symbols-outlined text-xs">chat</span> WhatsApp Remind
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quick Actions Panel */}
        <div className="lg:col-span-4 bg-white p-lg rounded-xl border border-outline-variant/30 shadow-sm space-y-md">
          <h2 className="text-lg font-bold text-primary border-b border-outline-variant/30 pb-sm">Quick Actions</h2>
          <div className="flex flex-col gap-sm">
            <Link href="/dashboard/students/register" className="w-full bg-primary text-on-primary text-center py-md rounded-lg font-semibold hover:bg-slate-800 transition-all flex items-center justify-center gap-sm">
              <span className="material-symbols-outlined text-sm">person_add</span> Register Student
            </Link>
            <Link href="/dashboard/seats" className="w-full border border-outline text-primary text-center py-md rounded-lg font-semibold hover:bg-surface-container transition-all flex items-center justify-center gap-sm">
              <span className="material-symbols-outlined text-sm">grid_view</span> Manage Seat Grid
            </Link>
            <Link href="/dashboard/notices" className="w-full border border-outline text-primary text-center py-md rounded-lg font-semibold hover:bg-surface-container transition-all flex items-center justify-center gap-sm">
              <span className="material-symbols-outlined text-sm">campaign</span> Post Announcement
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
