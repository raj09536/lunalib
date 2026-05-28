"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function StudentsDirectory() {
  const [students, setStudents] = useState<any[]>([]);
  const [seats, setSeats] = useState<any[]>([]);
  const [shifts, setShifts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filter & Search states
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Selected Student Profile Modal
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Student password reset states
  const [studentNewPassword, setStudentNewPassword] = useState("");
  const [resetPasswordLoading, setResetPasswordLoading] = useState(false);
  const [resetPasswordMessage, setResetPasswordMessage] = useState<string | null>(null);
  const [resetPasswordError, setResetPasswordError] = useState<string | null>(null);

  // Seat reassign states
  const [reassignLoading, setReassignLoading] = useState(false);
  const [reassignSuccess, setReassignSuccess] = useState<string | null>(null);
  const [reassignError, setReassignError] = useState<string | null>(null);
  const [selectedNewSeatId, setSelectedNewSeatId] = useState("");

  // Self registration states
  const [libraryId, setLibraryId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setStudentNewPassword("");
    setResetPasswordMessage(null);
    setResetPasswordError(null);
    setReassignSuccess(null);
    setReassignError(null);
    setSelectedNewSeatId("");
  }, [selectedStudent]);

  const fetchDirectoryData = async () => {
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

      // 1. Fetch students list with seat and shift details
      const { data: studentsList } = await supabase
        .from("students")
        .select(`
          id, name, email, phone, guardian_name, guardian_phone, photo_url, id_proof_url, status, joined_at, seat_id, shift_id, user_id,
          seats(seat_number), shifts(name)
        `)
        .eq("library_id", library.id)
        .order("joined_at", { ascending: false });

      // 2. Fetch all seats list (to calculate availability dynamically per shift)
      const { data: seatsList } = await supabase
        .from("seats")
        .select("id, seat_number")
        .eq("library_id", library.id);

      // 3. Fetch shifts
      const { data: shiftsList } = await supabase
        .from("shifts")
        .select("id, name")
        .eq("library_id", library.id);

      // Filter out pending self-registration requests (they go to the Requests page)
      const validStudents = (studentsList || []).filter(
        (s) => !(s.status === "suspended" && s.seat_id === null && s.shift_id === null)
      );

      setStudents(validStudents);
      setSeats(seatsList || []);
      setShifts(shiftsList || []);

    } catch (e) {
      console.error("Error loading student directory:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDirectoryData();
  }, []);

  const handleUpdateStatus = async (studentId: string, newStatus: "active" | "suspended" | "left", currentSeatId: string | null) => {
    setUpdatingStatus(true);
    try {
      // 1. If marking "left", vacate their assigned seat first
      if (newStatus === "left" && currentSeatId) {
        await supabase
          .from("seats")
          .update({ status: "available" })
          .eq("id", currentSeatId);
        
        // Unlink seat in student
        await supabase
          .from("students")
          .update({ seat_id: null })
          .eq("id", studentId);
      }

      // 2. If marking "active" or "suspended", just update status
      const { error } = await supabase
        .from("students")
        .update({ status: newStatus })
        .eq("id", studentId);

      if (error) throw error;

      await fetchDirectoryData();
      setSelectedStudent(null);
    } catch (e) {
      console.error("Error updating student status:", e);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleReassignSeat = async (studentId: string, newSeatId: string, oldSeatId: string | null) => {
    if (!newSeatId) return;
    setReassignLoading(true);
    setReassignSuccess(null);
    setReassignError(null);
    try {
      // 1. If had an old seat, mark it available
      if (oldSeatId) {
        const { error: seatErr1 } = await supabase
          .from("seats")
          .update({ status: "available" })
          .eq("id", oldSeatId);
        if (seatErr1) throw seatErr1;
      }

      // 2. Link student to new seat
      const { error: studentErr } = await supabase
        .from("students")
        .update({ seat_id: newSeatId })
        .eq("id", studentId);
      if (studentErr) throw studentErr;

      // 3. Mark new seat occupied
      const { error: seatErr2 } = await supabase
        .from("seats")
        .update({ status: "occupied" })
        .eq("id", newSeatId);
      if (seatErr2) throw seatErr2;

      // Find the seat number for the success message
      const assignedSeat = seats.find(s => s.id === newSeatId);
      setReassignSuccess(`Seat ${assignedSeat?.seat_number || ""} assigned successfully!`);
      setSelectedNewSeatId("");
      await fetchDirectoryData();
      // Update the selected student in the drawer with fresh data
      // so it reflects the new seat without closing
      setTimeout(() => {
        setSelectedStudent((prev: any) => prev ? { ...prev, seat_id: newSeatId, seats: assignedSeat } : null);
      }, 100);
    } catch (e: any) {
      console.error("Error reassigning seat:", e);
      setReassignError(e.message || "Failed to assign seat. Please try again.");
    } finally {
      setReassignLoading(false);
    }
  };

  const handleResetStudentPassword = async (studentUserId: string) => {
    if (!studentNewPassword || studentNewPassword.length < 6) {
      setResetPasswordError("Password must be at least 6 characters long.");
      return;
    }

    setResetPasswordLoading(true);
    setResetPasswordError(null);
    setResetPasswordMessage(null);

    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      if (!token) throw new Error("No authentication session found.");

      const res = await fetch("/api/admin/reset-student-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          studentUserId: studentUserId,
          newPassword: studentNewPassword,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to reset student password.");
      }

      setResetPasswordMessage("Student password reset successfully!");
      setStudentNewPassword("");
    } catch (err: any) {
      setResetPasswordError(err.message || "Something went wrong.");
    } finally {
      setResetPasswordLoading(false);
    }
  };

  const downloadQRCode = async () => {
    if (!libraryId) return;
    try {
      const registrationUrl = `${window.location.origin}/register/${libraryId}`;
      const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(registrationUrl)}`;
      
      const response = await fetch(qrApiUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      
      const a = document.createElement("a");
      a.href = url;
      a.download = `library-registration-qr-${libraryId}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to download QR Code", error);
    }
  };

  const handleCopyLink = () => {
    if (!libraryId) return;
    const registrationUrl = `${window.location.origin}/register/${libraryId}`;
    navigator.clipboard.writeText(registrationUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <span className="material-symbols-outlined text-secondary text-5xl animate-spin">progress_activity</span>
      </div>
    );
  }

  // Filter students based on search term & status
  const filteredStudents = students.filter(student => {
    const matchesSearch = 
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.phone.includes(searchTerm);

    const matchesStatus = 
      statusFilter === "all" || student.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-xl">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-md">
        <div>
          <h1 className="text-3xl font-bold text-primary">Students Directory</h1>
          <p className="text-sm text-on-surface-variant">View and manage registration status, seat assignments, and student files.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-sm w-full lg:w-auto">
          {libraryId && (
            <>
              {/* Copy Registration Link Button */}
              <button 
                onClick={handleCopyLink}
                className="px-md py-3 rounded-lg border border-outline-variant bg-white text-primary font-semibold hover:bg-surface-container-low transition-all active:scale-[0.98] text-sm flex items-center gap-xs shadow-sm"
              >
                <span className="material-symbols-outlined text-sm">
                  {copied ? "check_circle" : "content_copy"}
                </span>
                <span>{copied ? "Link Copied!" : "Copy Link"}</span>
              </button>

              {/* Download Registration QR Button */}
              <button 
                onClick={downloadQRCode}
                className="px-md py-3 rounded-lg border border-outline-variant bg-white text-primary font-semibold hover:bg-surface-container-low transition-all active:scale-[0.98] text-sm flex items-center gap-xs shadow-sm"
              >
                <span className="material-symbols-outlined text-sm">qr_code</span>
                <span>Download QR</span>
              </button>
            </>
          )}

          <Link href="/dashboard/students/register" className="bg-primary text-on-primary px-xl py-3 rounded-lg font-bold hover:bg-slate-800 transition-all flex items-center gap-xs shadow-sm">
            <span className="material-symbols-outlined text-sm">person_add</span> Register New Student
          </Link>
        </div>
      </div>

      {/* Filter and Search controls */}
      <div className="flex flex-col sm:flex-row gap-md items-center justify-between bg-white p-md rounded-xl border border-outline-variant/30 shadow-sm">
        <div className="relative w-full sm:w-80 group">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">search</span>
          <input 
            className="w-full pl-10 pr-md py-2 border border-outline-variant rounded-lg outline-none text-sm focus:border-secondary focus:ring-1 focus:ring-secondary"
            placeholder="Search by name or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-sm w-full sm:w-auto">
          <select 
            className="w-full sm:w-40 px-sm py-2 border rounded-lg text-sm bg-white"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="left">Left</option>
          </select>
        </div>
      </div>

      {/* Directory Table */}
      <div className="bg-white rounded-xl border border-outline-variant/30 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-surface-container text-on-surface-variant font-semibold">
                <th className="p-md">Student Profile</th>
                <th className="p-md">Seat / Shift</th>
                <th className="p-md">Guardian Contact</th>
                <th className="p-md">Joined Date</th>
                <th className="p-md">Status</th>
                <th className="p-md">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-xxl text-center text-on-surface-variant font-medium">
                    No matching student records found.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => {
                  const statusColors = 
                    student.status === "active" 
                      ? "bg-green-50 text-green-700 border-green-200" 
                      : student.status === "suspended"
                        ? "bg-yellow-50 text-yellow-700 border-yellow-200"
                        : "bg-red-50 text-red-700 border-red-200";

                  return (
                    <tr key={student.id} className="hover:bg-surface-container-low/30">
                      <td className="p-md">
                        <div className="flex items-center gap-md">
                          <div className="w-10 h-10 rounded-full bg-secondary-fixed text-secondary flex items-center justify-center font-bold text-sm overflow-hidden border">
                            {student.photo_url ? (
                              <img src={student.photo_url} alt="Profile" className="w-full h-full object-cover" />
                            ) : (
                              student.name.charAt(0).toUpperCase()
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-primary">{student.name}</p>
                            <p className="text-xs text-on-surface-variant">{student.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-md">
                        <div>
                          <p className="font-semibold text-primary">{student.seats?.seat_number || "Unassigned"}</p>
                          <p className="text-xs text-on-surface-variant">{student.shifts?.name || "No Shift"}</p>
                        </div>
                      </td>
                      <td className="p-md">
                        <div>
                          <p className="font-medium text-primary">{student.guardian_name || "N/A"}</p>
                          <p className="text-xs text-on-surface-variant">{student.guardian_phone || ""}</p>
                        </div>
                      </td>
                      <td className="p-md text-on-surface-variant">
                        {new Date(student.joined_at).toLocaleDateString("en-IN")}
                      </td>
                      <td className="p-md">
                        <span className={`px-sm py-1 border rounded-full text-xs font-bold uppercase ${statusColors}`}>
                          {student.status}
                        </span>
                      </td>
                      <td className="p-md">
                        <button 
                          onClick={() => setSelectedStudent(student)}
                          className="text-secondary font-bold hover:underline"
                        >
                          View Details
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student Profile Detail Drawer Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 bg-primary/45 backdrop-blur-sm z-50 flex justify-end">
          <div className="w-full max-w-md bg-white h-full p-lg md:p-xl flex flex-col justify-between shadow-2xl overflow-y-auto animate-reveal">
            
            {/* Header */}
            <div>
              <div className="flex justify-between items-center border-b border-outline-variant/30 pb-sm mb-lg">
                <h3 className="text-xl font-bold text-primary">Student Profile</h3>
                <button 
                  onClick={() => setSelectedStudent(null)}
                  className="material-symbols-outlined text-on-surface-variant hover:text-primary"
                >
                  close
                </button>
              </div>

              {/* Profile Details */}
              <div className="space-y-lg text-sm">
                
                {/* Photo & Basic Details */}
                <div className="flex items-center gap-md p-md bg-surface-container-low rounded-lg border">
                  <div className="w-16 h-16 rounded-full bg-secondary-fixed text-secondary flex items-center justify-center font-bold text-lg overflow-hidden border border-outline-variant">
                    {selectedStudent.photo_url ? (
                      <img src={selectedStudent.photo_url} alt="Profile" className="w-full h-full object-cover" />
                    ) : (
                      selectedStudent.name.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <h4 className="text-lg font-bold text-primary leading-tight">{selectedStudent.name}</h4>
                    <p className="text-xs text-on-surface-variant">{selectedStudent.email}</p>
                    <p className="text-xs text-on-surface-variant">{selectedStudent.phone}</p>
                    <p className="text-xs text-on-surface-variant mt-xs">Joined: {new Date(selectedStudent.joined_at).toLocaleDateString("en-IN")}</p>
                  </div>
                </div>

                {/* Guardian Details */}
                <div className="space-y-xs">
                  <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider block">Guardian Info</span>
                  <div className="p-md border rounded-lg space-y-sm bg-white">
                    <p className="text-primary font-medium">Name: <span className="font-bold">{selectedStudent.guardian_name || "N/A"}</span></p>
                    <p className="text-primary font-medium">Phone: <span className="font-bold">{selectedStudent.guardian_phone || "N/A"}</span></p>
                  </div>
                </div>

                {/* Assigned Seat details */}
                <div className="space-y-xs">
                  <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider block">Seat Allocation</span>
                  <div className="p-md border rounded-lg bg-white grid grid-cols-2 gap-md">
                    <div>
                      <span className="text-[10px] text-on-surface-variant block">SEAT NUMBER</span>
                      <span className="font-bold text-primary text-base">{selectedStudent.seats?.seat_number || "Unassigned"}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-on-surface-variant block">SHIFT</span>
                      <span className="font-bold text-primary text-base">{selectedStudent.shifts?.name || "None"}</span>
                    </div>
                  </div>
                  
                  {/* Reassign seat selector */}
                  <div className="pt-sm space-y-sm">
                    <label className="text-xs font-medium text-on-surface-variant block">Change Seat</label>
                    {(() => {
                      const availableSeats = seats.filter(seat => {
                        if (!selectedStudent.shift_id) return true;
                        // Seat is occupied if another active student has this seat in the SAME shift
                        const isOccupied = students.some(s => 
                          s.seat_id === seat.id && 
                          s.shift_id === selectedStudent.shift_id &&
                          s.status === "active" &&
                          s.id !== selectedStudent.id
                        );
                        return !isOccupied;
                      });

                      return availableSeats.length === 0 ? (
                        <p className="text-xs text-on-surface-variant bg-surface-container p-sm rounded border">
                          {seats.length === 0 ? "No seats created — go to Seat Management first." : "No vacant seats available in this shift."}
                        </p>
                      ) : (
                        <div className="flex gap-sm">
                          <select 
                            className="flex-1 px-sm py-2 border rounded bg-white text-xs outline-none focus:border-secondary"
                            value={selectedNewSeatId}
                            onChange={(e) => setSelectedNewSeatId(e.target.value)}
                          >
                            <option value="">Choose new vacant seat...</option>
                            {availableSeats.map(seat => (
                              <option key={seat.id} value={seat.id}>{seat.seat_number}</option>
                            ))}
                          </select>
                        <button
                          onClick={() => handleReassignSeat(selectedStudent.id, selectedNewSeatId, selectedStudent.seat_id)}
                          disabled={!selectedNewSeatId || reassignLoading}
                          className="px-md py-2 bg-primary text-white text-xs font-bold rounded hover:bg-slate-800 disabled:opacity-50 flex items-center gap-xs"
                        >
                          {reassignLoading ? (
                            <span className="material-symbols-outlined text-xs animate-spin">progress_activity</span>
                          ) : (
                            <span className="material-symbols-outlined text-xs">check</span>
                          )}
                          Assign
                        </button>
                      </div>
                    )})()}
                    {reassignSuccess && (
                      <div className="p-xs bg-green-50 text-green-700 border border-green-200 rounded text-xs flex items-center gap-xs">
                        <span className="material-symbols-outlined text-xs">check_circle</span>
                        {reassignSuccess}
                      </div>
                    )}
                    {reassignError && (
                      <div className="p-xs bg-error-container text-on-error-container border border-error/10 rounded text-xs">
                        {reassignError}
                      </div>
                    )}
                  </div>
                </div>

                {/* Uploaded Documents ID Proof */}
                {selectedStudent.id_proof_url && (
                  <div className="space-y-sm">
                    <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider block">Uploaded Identification</span>
                    <div className="border border-outline-variant/30 rounded-lg overflow-hidden bg-surface-container-low">
                      <div className="p-sm flex items-center justify-between border-b border-outline-variant/20 bg-white">
                        <div className="flex items-center gap-xs">
                          <span className="material-symbols-outlined text-secondary text-lg">badge</span>
                          <span className="text-xs text-primary font-semibold">ID Proof Document</span>
                        </div>
                        <a 
                          href={selectedStudent.id_proof_url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-[11px] font-bold text-secondary hover:underline flex items-center gap-xs"
                        >
                          Open in New Tab <span className="material-symbols-outlined text-xs">open_in_new</span>
                        </a>
                      </div>
                      
                      {/* Inline Preview */}
                      <div className="p-sm flex justify-center bg-white">
                        {selectedStudent.id_proof_url.endsWith(".pdf") ? (
                          <iframe 
                            src={selectedStudent.id_proof_url} 
                            className="w-full h-48 border-none rounded"
                            title="ID Proof PDF"
                          />
                        ) : (
                          <img 
                            src={selectedStudent.id_proof_url} 
                            alt="ID Proof" 
                            className="max-h-48 w-auto object-contain rounded hover:scale-105 transition-transform cursor-zoom-in"
                            onClick={() => window.open(selectedStudent.id_proof_url, "_blank")}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Student Status Change */}
                <div className="space-y-xs border-t border-outline-variant/30 pt-md">
                  <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider block">Modify Status</span>
                  <div className="flex gap-sm">
                    <button 
                      onClick={() => handleUpdateStatus(selectedStudent.id, "active", selectedStudent.seat_id)}
                      disabled={updatingStatus}
                      className="flex-1 py-2 text-xs font-bold border border-green-200 text-green-700 bg-green-50 hover:bg-green-100 rounded disabled:opacity-50"
                    >
                      Set Active
                    </button>
                    <button 
                      onClick={() => handleUpdateStatus(selectedStudent.id, "suspended", selectedStudent.seat_id)}
                      disabled={updatingStatus}
                      className="flex-1 py-2 text-xs font-bold border border-yellow-200 text-yellow-700 bg-yellow-50 hover:bg-yellow-100 rounded disabled:opacity-50"
                    >
                      Suspend
                    </button>
                    <button 
                      onClick={() => handleUpdateStatus(selectedStudent.id, "left", selectedStudent.seat_id)}
                      disabled={updatingStatus}
                      className="flex-1 py-2 text-xs font-bold border border-red-200 text-red-700 bg-red-50 hover:bg-red-100 rounded disabled:opacity-50"
                    >
                      Mark Left
                    </button>
                  </div>
                </div>

                {/* Reset Student Password Section */}
                <div className="space-y-xs border-t border-outline-variant/30 pt-md">
                  <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider block">Security Options</span>
                  {!selectedStudent.user_id ? (
                    <div className="p-sm bg-surface-container border rounded text-xs text-on-surface-variant">
                      <span className="font-semibold block mb-xs">No Account Linked</span>
                      This student has not created their login credentials yet. They must sign up first using the library registration details.
                    </div>
                  ) : (
                    <div className="space-y-sm">
                      <div className="space-y-xs">
                        <label className="text-xs font-medium text-on-surface-variant block">Reset Student Password</label>
                        <div className="flex gap-sm">
                          <input
                            type="password"
                            className="flex-1 px-sm py-2 border rounded bg-white text-xs outline-none focus:border-secondary"
                            placeholder="Enter new password"
                            value={studentNewPassword}
                            onChange={(e) => setStudentNewPassword(e.target.value)}
                          />
                          <button
                            onClick={() => handleResetStudentPassword(selectedStudent.user_id)}
                            disabled={resetPasswordLoading}
                            className="px-md py-2 text-xs font-bold bg-secondary text-white rounded hover:opacity-90 disabled:opacity-50 flex items-center justify-center"
                          >
                            {resetPasswordLoading ? "Saving..." : "Reset"}
                          </button>
                        </div>
                      </div>
                      
                      {resetPasswordMessage && (
                        <div className="p-xs bg-green-50 text-green-700 border border-green-200 rounded text-xs">
                          {resetPasswordMessage}
                        </div>
                      )}
                      {resetPasswordError && (
                        <div className="p-xs bg-error-container text-on-error-container border border-error/10 rounded text-xs">
                          {resetPasswordError}
                        </div>
                      )}
                    </div>
                  )}
                </div>

              </div>
            </div>

            {/* Footer */}
            <div className="border-t border-outline-variant/30 pt-md mt-lg">
              <button 
                onClick={() => setSelectedStudent(null)}
                className="w-full py-2 bg-primary-container text-white rounded font-semibold text-sm hover:opacity-90"
              >
                Close Profile
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
