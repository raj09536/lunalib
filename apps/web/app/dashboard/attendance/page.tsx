"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function AttendanceManagement() {
  const [attendance, setAttendance] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [libraryId, setLibraryId] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [activeTab, setActiveTab] = useState<"live" | "qr">("live");

  const fetchAttendanceData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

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

      setLibraryId(library.id);

      const todayStr = new Date().toISOString().split("T")[0];

      // 1. Fetch today's checkins
      const { data: checkins } = await supabase
        .from("attendance")
        .select("id, check_in_time, check_out_time, method, student_id, students(name, phone)")
        .eq("library_id", library.id)
        .eq("date", todayStr);

      // 2. Fetch all active students
      const { data: studentsList } = await supabase
        .from("students")
        .select("id, name, phone, seat_id, seats(seat_number)")
        .eq("library_id", library.id)
        .eq("status", "active");

      setAttendance(checkins || []);
      setStudents(studentsList || []);

    } catch (e) {
      console.error("Error loading attendance logs:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendanceData();
  }, []);

  const handleManualCheckIn = async (studentId: string) => {
    if (!libraryId) return;
    setUpdating(true);
    try {
      const todayStr = new Date().toISOString().split("T")[0];
      const { error } = await supabase
        .from("attendance")
        .insert({
          library_id: libraryId,
          student_id: studentId,
          date: todayStr,
          check_in_time: new Date().toISOString(),
          method: "manual",
        });

      if (error) throw error;
      await fetchAttendanceData();
    } catch (e) {
      console.error("Error doing manual check-in:", e);
    } finally {
      setUpdating(false);
    }
  };

  const handleManualCheckOut = async (attendanceId: string) => {
    setUpdating(true);
    try {
      const { error } = await supabase
        .from("attendance")
        .update({
          check_out_time: new Date().toISOString(),
        })
        .eq("id", attendanceId);

      if (error) throw error;
      await fetchAttendanceData();
    } catch (e) {
      console.error("Error doing manual check-out:", e);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <span className="material-symbols-outlined text-secondary text-5xl animate-spin">progress_activity</span>
      </div>
    );
  }

  const checkedInStudentIds = attendance.map(a => a.student_id);

  // Filter Present students list
  const presentStudents = attendance.map(a => {
    const student = students.find(s => s.id === a.student_id);
    return {
      attendanceId: a.id,
      name: a.students?.name || student?.name || "Unknown",
      phone: a.students?.phone || student?.phone || "",
      seatNumber: student?.seats?.seat_number || "Unassigned",
      checkIn: a.check_in_time ? new Date(a.check_in_time).toLocaleTimeString("en-IN") : "-",
      checkOut: a.check_out_time ? new Date(a.check_out_time).toLocaleTimeString("en-IN") : null,
      method: a.method,
    };
  });

  // Filter Absent students list
  const absentStudents = students.filter(s => !checkedInStudentIds.includes(s.id));

  return (
    <div className="space-y-xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-primary">Attendance System</h1>
        <p className="text-sm text-on-surface-variant">Live daily attendance log and checking overrides.</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-outline-variant/30 flex gap-md text-sm font-semibold">
        <button 
          onClick={() => setActiveTab("live")}
          className={`pb-sm border-b-2 px-xs ${activeTab === "live" ? "border-secondary text-secondary" : "border-transparent text-on-surface-variant"}`}
        >
          Today's Live Ledger
        </button>
        <button 
          onClick={() => setActiveTab("qr")}
          className={`pb-sm border-b-2 px-xs ${activeTab === "qr" ? "border-secondary text-secondary" : "border-transparent text-on-surface-variant"}`}
        >
          Check-in QR Code Display
        </button>
      </div>

      {/* Tab 1: Live Ledger */}
      {activeTab === "live" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg">
          {/* Present Table */}
          <div className="lg:col-span-7 bg-white rounded-xl border border-outline-variant/30 shadow-sm overflow-hidden">
            <div className="p-md border-b border-outline-variant/30 flex items-center justify-between">
              <h2 className="text-lg font-bold text-primary">Checked In ({presentStudents.length})</h2>
              <span className="w-3 h-3 rounded-full bg-green-500 block"></span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-surface-container text-on-surface-variant font-semibold">
                    <th className="p-sm">Student</th>
                    <th className="p-sm">Seat</th>
                    <th className="p-sm">Check In / Out</th>
                    <th className="p-sm">Method</th>
                    <th className="p-sm">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {presentStudents.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-xl text-center text-on-surface-variant">No check-ins today yet.</td>
                    </tr>
                  ) : (
                    presentStudents.map((p, idx) => (
                      <tr key={idx} className="hover:bg-surface-container-low/30">
                        <td className="p-sm">
                          <p className="font-bold text-primary">{p.name}</p>
                          <p className="text-xs text-on-surface-variant">{p.phone}</p>
                        </td>
                        <td className="p-sm font-semibold">{p.seatNumber}</td>
                        <td className="p-sm">
                          <p className="text-xs text-primary font-medium">In: {p.checkIn}</p>
                          <p className="text-xs text-on-surface-variant">
                            Out: {p.checkOut ? p.checkOut : <span className="text-red-500 font-semibold">Active</span>}
                          </p>
                        </td>
                        <td className="p-sm uppercase text-[10px] font-bold text-secondary">{p.method}</td>
                        <td className="p-sm">
                          {!p.checkOut && (
                            <button 
                              onClick={() => handleManualCheckOut(p.attendanceId)}
                              disabled={updating}
                              className="bg-primary hover:bg-slate-800 text-white px-md py-1 rounded text-xs font-semibold disabled:opacity-50"
                            >
                              Check Out
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Absent Table / Manual checkin override */}
          <div className="lg:col-span-5 bg-white rounded-xl border border-outline-variant/30 shadow-sm overflow-hidden">
            <div className="p-md border-b border-outline-variant/30 flex items-center justify-between">
              <h2 className="text-lg font-bold text-primary">Absent / Not In ({absentStudents.length})</h2>
              <span className="w-3 h-3 rounded-full bg-red-500 block"></span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-surface-container text-on-surface-variant font-semibold">
                    <th className="p-sm">Student</th>
                    <th className="p-sm">Seat</th>
                    <th className="p-sm">Override</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {absentStudents.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="p-xl text-center text-on-surface-variant">All students checked in. Good!</td>
                    </tr>
                  ) : (
                    absentStudents.map((abs, idx) => (
                      <tr key={idx} className="hover:bg-surface-container-low/30">
                        <td className="p-sm">
                          <p className="font-bold text-primary">{abs.name}</p>
                          <p className="text-xs text-on-surface-variant">{abs.phone}</p>
                        </td>
                        <td className="p-sm font-semibold">{abs.seats?.seat_number || "Unassigned"}</td>
                        <td className="p-sm">
                          <button 
                            onClick={() => handleManualCheckIn(abs.id)}
                            disabled={updating}
                            className="bg-secondary hover:opacity-90 text-white px-md py-1 rounded text-xs font-semibold disabled:opacity-50"
                          >
                            Check In
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: QR Code Display */}
      {activeTab === "qr" && libraryId && (
        <div className="bg-white p-lg md:p-xxl rounded-xl border border-outline-variant/30 shadow-sm flex flex-col items-center justify-center space-y-lg max-w-md mx-auto text-center">
          <div>
            <h2 className="text-xl font-bold text-primary">Library Scan-to-Enter</h2>
            <p className="text-xs text-on-surface-variant">Place this display at the library entrance. Students scan this QR to check-in.</p>
          </div>
          
          {/* Real QR code container */}
          <div className="w-64 h-64 border-4 border-primary rounded-xl p-md flex items-center justify-center bg-white shadow-md relative overflow-hidden">
            <img 
              src={`https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(`${window.location.origin}/student/checkin/${libraryId}`)}`}
              alt="Check-in QR Code"
              className="w-full h-full object-contain"
            />
          </div>

          <div className="space-y-xs">
            <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest block">Verification Policy</span>
            <p className="text-xs text-on-surface-variant">GPS radius validation matches their location to your library coordinates.</p>
          </div>

          <div className="flex gap-md pt-sm">
            <button 
              onClick={() => {
                const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=1000x1000&data=${encodeURIComponent(`${window.location.origin}/student/checkin/${libraryId}`)}`;
                fetch(qrUrl)
                  .then(res => res.blob())
                  .then(blob => {
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `checkin-qr-${libraryId}.png`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    window.URL.revokeObjectURL(url);
                  });
              }}
              className="border-2 border-primary text-primary hover:bg-surface-container-low px-xl py-2 rounded-lg font-bold text-xs flex items-center gap-xs transition-colors"
            >
              <span className="material-symbols-outlined text-sm">download</span> Download QR
            </button>
            <button 
              onClick={() => window.print()}
              className="bg-primary hover:bg-slate-800 text-white px-xl py-2 rounded-lg font-bold text-xs flex items-center gap-xs transition-colors"
            >
              <span className="material-symbols-outlined text-sm">print</span> Print Display
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
