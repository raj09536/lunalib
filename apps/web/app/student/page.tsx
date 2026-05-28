"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function StudentDashboard() {
  const [student, setStudent] = useState<any | null>(null);
  const [library, setLibrary] = useState<any | null>(null);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [feeRecords, setFeeRecords] = useState<any[]>([]);
  const [notices, setNotices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submittingLeave, setSubmittingLeave] = useState(false);


  // Leave Form states
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [leaveReason, setLeaveReason] = useState("");
  const [leaveSuccess, setLeaveSuccess] = useState(false);

  const fetchStudentDashboardData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // 1. Fetch student details with seat and shift info
      const { data: studentData, error: studErr } = await supabase
        .from("students")
        .select(`
          id, name, phone, library_id, seat_id, shift_id, status,
          seats(seat_number), shifts(name, start_time, end_time)
        `)
        .eq("user_id", user.id)
        .single();

      if (studErr || !studentData) throw studErr;
      setStudent(studentData);

      // 2. Fetch library details
      const { data: libData, error: libErr } = await supabase
        .from("libraries")
        .select("*")
        .eq("id", studentData.library_id)
        .single();
        
      if (libErr) console.error("Error fetching library:", libErr);
      setLibrary(libData);

      // 3. Fetch current month's attendance
      const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0];
      const { data: attList } = await supabase
        .from("attendance")
        .select("date, check_in_time, check_out_time, method")
        .eq("student_id", studentData.id)
        .gte("date", startOfMonth);

      setAttendance(attList || []);

      // 4. Fetch fee records
      const { data: fees } = await supabase
        .from("fee_records")
        .select("amount, due_date, paid_at, status")
        .eq("student_id", studentData.id)
        .order("due_date", { ascending: false });

      setFeeRecords(fees || []);

      // 5. Fetch announcements/notices
      const { data: noticesList } = await supabase
        .from("notices")
        .select("title, body, created_at")
        .eq("library_id", studentData.library_id)
        .order("created_at", { ascending: false })
        .range(0, 2);

      setNotices(noticesList || []);



    } catch (e) {
      console.error("Error loading student dashboard:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentDashboardData();
  }, []);


  // Leave Request Submission
  const handleLeaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    setSubmittingLeave(true);
    setLeaveSuccess(false);

    try {
      const { error } = await supabase
        .from("leave_requests")
        .insert({
          student_id: student.id,
          library_id: student.library_id,
          from_date: fromDate,
          to_date: toDate,
          reason: leaveReason,
          status: "pending",
        });

      if (error) throw error;
      
      setFromDate("");
      setToDate("");
      setLeaveReason("");
      setLeaveSuccess(true);
      setTimeout(() => setLeaveSuccess(false), 3000);
    } catch (err) {
      console.error("Error applying for leave:", err);
    } finally {
      setSubmittingLeave(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <span className="material-symbols-outlined text-secondary text-5xl animate-spin">progress_activity</span>
      </div>
    );
  }

  // Calculate Attendance Percentage
  const daysInMonth = new Date().getDate();
  const presentDays = attendance.length;
  const attendancePercentage = daysInMonth ? Math.round((presentDays / daysInMonth) * 100) : 0;

  // Next due payment
  const unpaidRecords = feeRecords.filter(f => f.status === "unpaid");
  const nextPayment = unpaidRecords.length > 0 ? unpaidRecords[0] : null;

  return (
    <div className="space-y-xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-primary">Student Dashboard</h1>
        <p className="text-sm text-on-surface-variant">Welcome back, {student?.name}. Manage your reading room bookings.</p>
      </div>

      {/* Info Rows */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-lg">
        {/* Seat Card */}
        <div className="bg-white p-lg rounded-xl border border-outline-variant/30 shadow-sm flex items-center justify-between">
          <div className="space-y-xs">
            <span className="text-[10px] font-bold text-on-surface-variant block uppercase tracking-wider">My Seat & Shift</span>
            <span className="text-xl font-bold text-primary block">Seat: {student?.seats?.seat_number || "Unassigned"}</span>
            <span className="text-xs text-on-surface-variant block">{student?.shifts?.name || "No shift"} ({student?.shifts?.start_time?.substring(0, 5)} - {student?.shifts?.end_time?.substring(0, 5)})</span>
          </div>
          <span className="material-symbols-outlined text-secondary text-4xl">event_seat</span>
        </div>

        {/* Attendance Card */}
        <div className="bg-white p-lg rounded-xl border border-outline-variant/30 shadow-sm flex items-center justify-between">
          <div className="space-y-xs">
            <span className="text-[10px] font-bold text-on-surface-variant block uppercase tracking-wider">Attendance % (This Month)</span>
            <span className="text-xl font-bold text-primary block">{attendancePercentage}%</span>
            <span className="text-xs text-on-surface-variant block">{presentDays} days present out of {daysInMonth} days elapsed</span>
          </div>
          <span className="material-symbols-outlined text-secondary text-4xl">calendar_month</span>
        </div>

        {/* Dues Card */}
        <div className="bg-white p-lg rounded-xl border border-outline-variant/30 shadow-sm flex items-center justify-between">
          <div className="space-y-xs">
            <span className="text-[10px] font-bold text-on-surface-variant block uppercase tracking-wider">Upcoming Fee Dues</span>
            {nextPayment ? (
              <>
                <span className="text-xl font-bold text-red-600 block">₹{nextPayment.amount}</span>
                <span className="text-xs text-on-surface-variant block">Due by {new Date(nextPayment.due_date).toLocaleDateString("en-IN")}</span>
              </>
            ) : (
              <>
                <span className="text-xl font-bold text-green-600 block">All Paid</span>
                <span className="text-xs text-on-surface-variant block">No pending invoices</span>
              </>
            )}
          </div>
          <span className="material-symbols-outlined text-secondary text-4xl">payments</span>
        </div>
      </div>

      {/* Main Student layout columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg">
        
        {/* Left: Study Tracker & Leave Application */}
        <div className="lg:col-span-7 space-y-lg">


          {/* Leave Application form */}
          <div className="bg-white p-lg rounded-xl border border-outline-variant/30 shadow-sm space-y-md">
            <h2 className="text-lg font-bold text-primary border-b border-outline-variant/30 pb-sm">Apply for Leave</h2>
            <p className="text-xs text-on-surface-variant">Submit leave applications to protect your seat from being reassigned during absences.</p>
            
            {leaveSuccess && (
              <div className="p-sm bg-green-50 text-green-800 rounded-lg text-xs border border-green-200">
                Leave application submitted successfully.
              </div>
            )}

            <form onSubmit={handleLeaveSubmit} className="space-y-sm">
              <div className="grid grid-cols-2 gap-sm">
                <div className="space-y-xs">
                  <label className="text-[10px] font-bold text-on-surface-variant">From Date</label>
                  <input 
                    type="date"
                    required
                    className="w-full px-sm py-2 border rounded-lg text-xs bg-white"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                  />
                </div>
                <div className="space-y-xs">
                  <label className="text-[10px] font-bold text-on-surface-variant">To Date</label>
                  <input 
                    type="date"
                    required
                    className="w-full px-sm py-2 border rounded-lg text-xs bg-white"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-xs">
                <label className="text-[10px] font-bold text-on-surface-variant">Reason for Absence</label>
                <textarea 
                  rows={3}
                  required
                  placeholder="e.g. Preparing for exams out of station / family emergency"
                  className="w-full px-sm py-2 border rounded-lg text-xs bg-white resize-none"
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                />
              </div>
              <button 
                type="submit"
                disabled={submittingLeave}
                className="w-full py-2 bg-primary text-white rounded-lg font-semibold text-xs hover:bg-slate-800 disabled:opacity-50"
              >
                Submit Application
              </button>
            </form>
          </div>
        </div>

        {/* Right: Notices / Library Info */}
        <div className="lg:col-span-5 space-y-lg">
          {/* Library Announcements */}
          <div className="bg-white p-lg rounded-xl border border-outline-variant/30 shadow-sm space-y-md">
            <h2 className="text-lg font-bold text-primary border-b border-outline-variant/30 pb-sm">Library Notices</h2>
            {notices.length === 0 ? (
              <p className="text-sm text-on-surface-variant text-center py-md">No announcements from the library owner yet.</p>
            ) : (
              <div className="space-y-md">
                {notices.map((n, idx) => (
                  <div key={idx} className="p-md bg-surface-container-low rounded-lg border border-outline-variant/30 space-y-xs">
                    <h3 className="font-bold text-primary text-sm">{n.title}</h3>
                    <span className="text-[10px] text-on-surface-variant block font-medium">
                      Posted: {new Date(n.created_at).toLocaleDateString("en-IN")}
                    </span>
                    <p className="text-xs text-on-surface-variant leading-relaxed">{n.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
