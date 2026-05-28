"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function RequestsPage() {
  const [requests, setRequests] = useState<any[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"registration" | "leave">("registration");
  const [seats, setSeats] = useState<any[]>([]);
  const [shifts, setShifts] = useState<any[]>([]);
  const [activeStudents, setActiveStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [libraryId, setLibraryId] = useState<string | null>(null);

  // Modal State
  const [selectedRequest, setSelectedRequest] = useState<any | null>(null);
  const [selectedShiftId, setSelectedShiftId] = useState("");
  const [selectedSeatId, setSelectedSeatId] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchRequestsData = async () => {
    try {
      setLoading(true);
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

      // 1. Fetch pending requests (suspended status)
      const { data: requestsList } = await supabase
        .from("students")
        .select("*")
        .eq("library_id", library.id)
        .eq("status", "suspended")
        .order("joined_at", { ascending: false });

      // 2. Fetch all seats
      const { data: seatsList } = await supabase
        .from("seats")
        .select("id, seat_number")
        .eq("library_id", library.id);

      // 3. Fetch shifts
      const { data: shiftsList } = await supabase
        .from("shifts")
        .select("id, name")
        .eq("library_id", library.id);

      // 4. Fetch active students to calculate seat availability
      const { data: activeList } = await supabase
        .from("students")
        .select("seat_id, shift_id")
        .eq("library_id", library.id)
        .eq("status", "active");

      // 5. Fetch leave requests
      const { data: leaveList } = await supabase
        .from("leave_requests")
        .select("*, students(name, photo_url, phone)")
        .eq("library_id", library.id)
        .eq("status", "pending");

      setRequests(requestsList || []);
      setLeaveRequests(leaveList || []);
      setSeats(seatsList || []);
      setShifts(shiftsList || []);
      setActiveStudents(activeList || []);
    } catch (e) {
      console.error("Error loading requests:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequestsData();
  }, []);

  const handleApprove = async () => {
    if (!selectedShiftId || !selectedSeatId) {
      setActionError("Please select both a Shift and a Seat to approve the request.");
      return;
    }

    setActionLoading(true);
    setActionError(null);
    try {
      // 1. Update Student
      const { error: studentErr } = await supabase
        .from("students")
        .update({
          shift_id: selectedShiftId,
          seat_id: selectedSeatId,
          status: "active"
        })
        .eq("id", selectedRequest.id);
      
      if (studentErr) throw studentErr;

      // 2. Update Seat status to occupied (only if it's the standard tracking way)
      const { error: seatErr } = await supabase
        .from("seats")
        .update({ status: "occupied" })
        .eq("id", selectedSeatId);
      
      if (seatErr) throw seatErr;

      setSelectedRequest(null);
      setSelectedShiftId("");
      setSelectedSeatId("");
      await fetchRequestsData();
    } catch (err: any) {
      setActionError(err.message || "Failed to approve request.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    const confirmReject = window.confirm("Are you sure you want to reject and delete this registration request?");
    if (!confirmReject) return;

    setActionLoading(true);
    setActionError(null);
    try {
      // If the student has a user_id (auth account), delete it too
      if (selectedRequest.user_id) {
        const session = await supabase.auth.getSession();
        const token = session.data.session?.access_token;
        if (token) {
          await fetch("/api/admin/delete-student-user", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify({ studentUserId: selectedRequest.user_id }),
          });
        }
      }

      const { error } = await supabase
        .from("students")
        .delete()
        .eq("id", selectedRequest.id);

      if (error) throw error;
      
      setSelectedRequest(null);
      await fetchRequestsData();
    } catch (err: any) {
      setActionError(err.message || "Failed to reject request.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleApproveLeave = async (leaveId: string) => {
    try {
      await supabase
        .from("leave_requests")
        .update({ status: "approved" })
        .eq("id", leaveId);
      await fetchRequestsData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleRejectLeave = async (leaveId: string) => {
    try {
      await supabase
        .from("leave_requests")
        .update({ status: "rejected" })
        .eq("id", leaveId);
      await fetchRequestsData();
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex justify-center items-center h-full">
        <span className="material-symbols-outlined text-secondary text-5xl animate-spin">progress_activity</span>
      </div>
    );
  }

  // Calculate available seats for the selected shift
  const availableSeats = seats.filter(seat => {
    if (!selectedShiftId) return true; // Show all if no shift selected
    const isOccupied = activeStudents.some(s => s.seat_id === seat.id && s.shift_id === selectedShiftId);
    return !isOccupied;
  });

  return (
    <div className="flex-1 p-6 md:p-10 bg-surface-container-lowest h-screen overflow-y-auto">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-primary mb-2">Pending Requests</h1>
          <p className="text-on-surface-variant">Review and approve applications.</p>
        </div>
      </header>

      <div className="flex gap-4 mb-6 border-b border-outline-variant/50 pb-2">
        <button 
          onClick={() => setActiveTab("registration")}
          className={`px-4 py-2 font-bold ${activeTab === "registration" ? "text-primary border-b-2 border-primary" : "text-on-surface-variant"}`}
        >
          Registration Requests
        </button>
        <button 
          onClick={() => setActiveTab("leave")}
          className={`px-4 py-2 font-bold ${activeTab === "leave" ? "text-primary border-b-2 border-primary" : "text-on-surface-variant"}`}
        >
          Leave Applications
        </button>
      </div>

      {activeTab === "registration" ? (
        requests.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-xl border border-dashed border-outline-variant">
            <span className="material-symbols-outlined text-[64px] text-outline mb-4">inbox</span>
            <h3 className="text-xl font-bold text-primary mb-2">No pending requests</h3>
            <p className="text-on-surface-variant text-sm">When students register using the self-registration link, they will appear here.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {requests.map(req => (
              <div key={req.id} className="bg-white rounded-xl border border-outline-variant p-6 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-4 mb-4">
                  {req.photo_url ? (
                    <img src={req.photo_url} alt={req.name} className="w-16 h-16 rounded-full object-cover border border-outline-variant" />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center">
                      <span className="material-symbols-outlined text-[32px] text-outline">person</span>
                    </div>
                  )}
                  <div>
                    <h3 className="text-lg font-bold text-primary">{req.name}</h3>
                    <p className="text-sm text-on-surface-variant flex items-center gap-1 mt-1">
                      <span className="material-symbols-outlined text-[16px]">call</span>
                      {req.phone}
                    </p>
                    {req.email && (
                      <p className="text-sm text-on-surface-variant flex items-center gap-1 mt-0.5">
                        <span className="material-symbols-outlined text-[16px]">mail</span>
                        {req.email}
                      </p>
                    )}
                    <span className="inline-block px-2 py-1 bg-secondary-container text-on-secondary-container text-[10px] font-bold rounded mt-2 uppercase tracking-wider">
                      New Application
                    </span>
                  </div>
                </div>
                <div className="text-sm text-on-surface-variant mb-4 border-t border-outline-variant/30 pt-4">
                  <p><span className="font-semibold">Guardian:</span> {req.guardian_name || "N/A"}</p>
                  <p><span className="font-semibold">Applied:</span> {new Date(req.joined_at).toLocaleDateString()}</p>
                </div>
                <button
                  onClick={() => {
                    setSelectedRequest(req);
                    setSelectedShiftId(req.shift_id || "");
                    setSelectedSeatId(req.seat_id || "");
                  }}
                  className="w-full py-2 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition-colors"
                >
                  Review Application
                </button>
              </div>
            ))}
          </div>
        )
      ) : (
        leaveRequests.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-xl border border-dashed border-outline-variant">
            <span className="material-symbols-outlined text-[64px] text-outline mb-4">inbox</span>
            <h3 className="text-xl font-bold text-primary mb-2">No leave requests</h3>
            <p className="text-on-surface-variant text-sm">When students apply for leave, they will appear here.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {leaveRequests.map(leave => (
              <div key={leave.id} className="bg-white rounded-xl border border-outline-variant p-6 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start gap-4 mb-4">
                  {leave.students?.photo_url ? (
                    <img src={leave.students?.photo_url} alt="Profile" className="w-12 h-12 rounded-full object-cover border border-outline-variant" />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-surface-container flex items-center justify-center">
                      <span className="material-symbols-outlined text-[24px] text-outline">person</span>
                    </div>
                  )}
                  <div>
                    <h3 className="font-bold text-primary text-lg">{leave.students?.name}</h3>
                    <p className="text-xs text-on-surface-variant">{leave.students?.phone}</p>
                  </div>
                </div>
                <div className="text-sm space-y-2 mb-4 border-t border-outline-variant/30 pt-4">
                  <p><span className="font-semibold text-primary">From:</span> {new Date(leave.from_date).toLocaleDateString()}</p>
                  <p><span className="font-semibold text-primary">To:</span> {new Date(leave.to_date).toLocaleDateString()}</p>
                  <p><span className="font-semibold text-primary block mb-1">Reason:</span> <span className="bg-surface-container-low p-2 rounded block">{leave.reason}</span></p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleApproveLeave(leave.id)} className="flex-1 py-2 bg-green-500 text-white font-bold rounded-lg hover:bg-green-600 transition-colors">Approve</button>
                  <button onClick={() => handleRejectLeave(leave.id)} className="flex-1 py-2 bg-red-500 text-white font-bold rounded-lg hover:bg-red-600 transition-colors">Reject</button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* Review Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto form-shadow">
            <div className="p-6 border-b border-outline-variant flex justify-between items-center bg-surface-container-lowest sticky top-0 z-10">
              <h2 className="text-xl font-bold text-primary">Review Application</h2>
              <button 
                onClick={() => {
                  setSelectedRequest(null);
                  setSelectedShiftId("");
                  setSelectedSeatId("");
                  setActionError(null);
                }} 
                className="material-symbols-outlined hover:text-error transition-colors"
              >
                close
              </button>
            </div>
            
            <div className="p-6 space-y-8">
              {actionError && (
                <div className="p-3 bg-error-container text-on-error-container text-sm rounded-lg flex items-center gap-2">
                  <span className="material-symbols-outlined text-base">error</span>
                  <span>{actionError}</span>
                </div>
              )}

              {/* Applicant Details */}
              <div className="flex flex-col md:flex-row gap-6">
                <div className="flex-shrink-0">
                  <p className="text-xs font-semibold text-on-surface-variant mb-2 uppercase tracking-wider">Applicant Photo</p>
                  {selectedRequest.photo_url ? (
                    <img src={selectedRequest.photo_url} alt="Applicant" className="w-32 h-32 object-cover rounded-xl border border-outline-variant shadow-sm" />
                  ) : (
                    <div className="w-32 h-32 rounded-xl bg-surface-container flex items-center justify-center border border-outline-variant border-dashed">
                      <span className="material-symbols-outlined text-4xl text-outline">no_photography</span>
                    </div>
                  )}
                </div>
                <div className="flex-1 space-y-4">
                  <div>
                    <h3 className="text-2xl font-bold text-primary">{selectedRequest.name}</h3>
                    <p className="text-on-surface-variant">{selectedRequest.phone}</p>
                    {selectedRequest.email && (
                      <p className="text-on-surface-variant flex items-center gap-1 mt-1">
                        <span className="material-symbols-outlined text-[16px]">mail</span>
                        {selectedRequest.email}
                      </p>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-4 bg-surface-container-low p-4 rounded-lg">
                    <div>
                      <p className="text-xs text-on-surface-variant mb-1">Guardian Name</p>
                      <p className="text-sm font-semibold text-primary">{selectedRequest.guardian_name || "N/A"}</p>
                    </div>
                    <div>
                      <p className="text-xs text-on-surface-variant mb-1">Guardian Phone</p>
                      <p className="text-sm font-semibold text-primary">{selectedRequest.guardian_phone || "N/A"}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* ID Proof */}
              <div>
                <p className="text-xs font-semibold text-on-surface-variant mb-2 uppercase tracking-wider">ID Proof Document</p>
                {selectedRequest.id_proof_url ? (
                  <div className="border border-outline-variant rounded-xl overflow-hidden shadow-sm">
                    {selectedRequest.id_proof_url.endsWith(".pdf") ? (
                      <div className="flex flex-col items-center justify-center p-10 bg-surface-container-low">
                        <span className="material-symbols-outlined text-6xl text-error mb-2">picture_as_pdf</span>
                        <a href={selectedRequest.id_proof_url} target="_blank" rel="noreferrer" className="text-secondary hover:underline font-semibold">View PDF Document</a>
                      </div>
                    ) : (
                      <img src={selectedRequest.id_proof_url} alt="ID Proof" className="w-full h-auto max-h-64 object-contain bg-surface-container-lowest" />
                    )}
                  </div>
                ) : (
                  <div className="p-6 bg-surface-container text-center rounded-xl text-on-surface-variant italic text-sm">
                    No ID proof uploaded.
                  </div>
                )}
              </div>

              {/* Assignment Controls */}
              <div className="border-t border-outline-variant/30 pt-6">
                <h3 className="text-lg font-bold text-primary mb-4">Assign Seat & Shift</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-sm font-semibold text-on-surface-variant">Select Shift</label>
                    <select 
                      className="w-full px-4 py-2 border border-outline-variant rounded-lg focus:ring-2 focus:ring-secondary/20 bg-white"
                      value={selectedShiftId}
                      onChange={(e) => {
                        setSelectedShiftId(e.target.value);
                        setSelectedSeatId("");
                      }}
                    >
                      <option value="">-- Choose Shift --</option>
                      {shifts.map(sh => (
                        <option key={sh.id} value={sh.id}>{sh.name}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="space-y-1">
                    <label className="text-sm font-semibold text-on-surface-variant">Select Seat</label>
                    <select 
                      className="w-full px-4 py-2 border border-outline-variant rounded-lg focus:ring-2 focus:ring-secondary/20 bg-white disabled:bg-surface-container"
                      value={selectedSeatId}
                      onChange={(e) => setSelectedSeatId(e.target.value)}
                      disabled={!selectedShiftId}
                    >
                      <option value="">{selectedShiftId ? "-- Choose Available Seat --" : "Select Shift First"}</option>
                      {availableSeats.map(seat => (
                        <option key={seat.id} value={seat.id}>Seat {seat.seat_number}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-6 border-t border-outline-variant bg-surface-container-lowest flex gap-4 sticky bottom-0">
              <button 
                onClick={handleReject}
                disabled={actionLoading}
                className="flex-1 py-3 bg-error-container text-on-error-container font-bold rounded-lg hover:bg-error/20 transition-colors disabled:opacity-50"
              >
                Reject & Delete
              </button>
              <button 
                onClick={handleApprove}
                disabled={actionLoading}
                className="flex-1 py-3 bg-primary text-white font-bold rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {actionLoading ? (
                  <>
                    <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>
                    Processing...
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-sm">how_to_reg</span>
                    Approve Request
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
