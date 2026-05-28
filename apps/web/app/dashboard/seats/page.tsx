"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function SeatsManagement() {
  const [seats, setSeats] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [shifts, setShifts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [libraryId, setLibraryId] = useState<string | null>(null);

  // Modal / Interaction states
  const [selectedSeat, setSelectedSeat] = useState<any | null>(null);
  const [showSwapModal, setShowSwapModal] = useState(false);
  const [swapTargetStudentId, setSwapTargetStudentId] = useState("");
  const [assignStudentId, setAssignStudentId] = useState("");
  const [updating, setUpdating] = useState(false);

  // Fetch all seats and related info
  const fetchSeatsData = async () => {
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

      // 1. Fetch seats with shifts
      const { data: seatsList } = await supabase
        .from("seats")
        .select("id, seat_number, row, col, status, shift_id, shifts(name, start_time, end_time)")
        .eq("library_id", library.id)
        .order("row", { ascending: true })
        .order("col", { ascending: true });

      // 2. Fetch students assigned to seats
      const { data: studentsList } = await supabase
        .from("students")
        .select("id, name, phone, seat_id, status")
        .eq("library_id", library.id);

      // 3. Fetch shifts list
      const { data: shiftsList } = await supabase
        .from("shifts")
        .select("id, name")
        .eq("library_id", library.id);

      setSeats(seatsList || []);
      setStudents(studentsList || []);
      setShifts(shiftsList || []);

    } catch (e) {
      console.error("Error fetching seats:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSeatsData();
  }, []);

  const handleSeatClick = (seat: any) => {
    // Find if a student occupies this seat
    const student = students.find(s => s.seat_id === seat.id && s.status === "active");
    setSelectedSeat({ ...seat, student });
  };

  const handleUpdateStatus = async (status: "available" | "occupied" | "reserved") => {
    if (!selectedSeat) return;
    setUpdating(true);

    try {
      // If marking available, unlink the student currently on it
      if (status === "available" && selectedSeat.student) {
        await supabase
          .from("students")
          .update({ seat_id: null })
          .eq("id", selectedSeat.student.id);
      }

      // Update seat status
      const { error } = await supabase
        .from("seats")
        .update({ status })
        .eq("id", selectedSeat.id);

      if (error) throw error;

      await fetchSeatsData();
      setSelectedSeat(null);
    } catch (e) {
      console.error("Error updating seat:", e);
    } finally {
      setUpdating(false);
    }
  };

  const handleAssignSeat = async () => {
    if (!selectedSeat || !assignStudentId) return;
    setUpdating(true);

    try {
      // 1. Link student to this seat
      const { error: studentErr } = await supabase
        .from("students")
        .update({ seat_id: selectedSeat.id })
        .eq("id", assignStudentId);

      if (studentErr) throw studentErr;

      // 2. Update seat status to occupied
      const { error: seatErr } = await supabase
        .from("seats")
        .update({ status: "occupied" })
        .eq("id", selectedSeat.id);

      if (seatErr) throw seatErr;

      await fetchSeatsData();
      setSelectedSeat(null);
      setAssignStudentId("");
    } catch (e) {
      console.error("Error assigning seat:", e);
    } finally {
      setUpdating(false);
    }
  };

  const handleSwapSeat = async () => {
    if (!selectedSeat?.student || !swapTargetStudentId) return;
    setUpdating(true);

    try {
      const sourceStudent = selectedSeat.student;
      const targetStudent = students.find(s => s.id === swapTargetStudentId);

      if (!targetStudent) return;

      const targetSeatId = targetStudent.seat_id;

      // 1. Set source student seat_id to target seat_id
      await supabase
        .from("students")
        .update({ seat_id: targetSeatId })
        .eq("id", sourceStudent.id);

      // 2. Set target student seat_id to source seat_id
      await supabase
        .from("students")
        .update({ seat_id: selectedSeat.id })
        .eq("id", targetStudent.id);

      // 3. Update target seat status if target student had none
      if (!targetSeatId) {
        await supabase
          .from("seats")
          .update({ status: "available" })
          .eq("id", selectedSeat.id);
      }

      await fetchSeatsData();
      setSelectedSeat(null);
      setShowSwapModal(false);
      setSwapTargetStudentId("");
    } catch (e) {
      console.error("Error swapping seats:", e);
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

  // Group seats by rows for rendering the grid
  const rowGroups: { [key: number]: any[] } = {};
  seats.forEach(s => {
    if (!rowGroups[s.row]) rowGroups[s.row] = [];
    rowGroups[s.row].push(s);
  });

  // Filter students who are active and have NO seats assigned (eligible to assign)
  const unassignedStudents = students.filter(s => !s.seat_id && s.status === "active");
  // Active students who have seats assigned (eligible to swap)
  const assignedStudents = students.filter(s => s.seat_id && s.id !== selectedSeat?.student?.id && s.status === "active");

  return (
    <div className="space-y-xl">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-primary">Seat Management</h1>
          <p className="text-sm text-on-surface-variant">Visual layout builder of your reading room study seats.</p>
        </div>
        {/* Status Legend */}
        <div className="flex gap-md text-xs font-semibold">
          <div className="flex items-center gap-xs"><span className="w-3 h-3 rounded-full bg-green-500 block"></span> Occupied</div>
          <div className="flex items-center gap-xs"><span className="w-3 h-3 rounded-full bg-red-500 block"></span> Available</div>
          <div className="flex items-center gap-xs"><span className="w-3 h-3 rounded-full bg-yellow-500 block"></span> Reserved</div>
        </div>
      </div>

      {/* Visual Seats Grid */}
      <div className="bg-white p-lg rounded-xl border border-outline-variant/30 shadow-sm flex flex-col gap-sm overflow-auto items-center min-h-[300px]">
        {Object.entries(rowGroups).map(([rowNum, rowSeats]) => (
          <div key={rowNum} className="flex gap-sm">
            {rowSeats.map((seat) => {
              const bg = 
                seat.status === "occupied" 
                  ? "bg-green-50 border-green-500 text-green-700" 
                  : seat.status === "reserved"
                    ? "bg-yellow-50 border-yellow-500 text-yellow-700"
                    : "bg-red-50 border-red-500 text-red-700";

              return (
                <div 
                  key={seat.id} 
                  onClick={() => handleSeatClick(seat)}
                  className={`w-14 h-14 border-2 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:scale-105 transition-all select-none ${bg}`}
                >
                  <span className="text-xs font-bold">{seat.seat_number}</span>
                  <span className="text-[8px] truncate max-w-full block font-medium opacity-80">
                    {seat.shifts?.name?.split(" ")[0]}
                  </span>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Seat Details Modal Drawer */}
      {selectedSeat && (
        <div className="fixed inset-0 bg-primary/45 backdrop-blur-sm z-50 flex justify-end">
          <div className="w-full max-w-md bg-white h-full p-lg md:p-xl flex flex-col justify-between shadow-2xl relative animate-reveal">
            
            {/* Modal Header */}
            <div>
              <div className="flex justify-between items-center border-b border-outline-variant/30 pb-sm mb-lg">
                <h3 className="text-xl font-bold text-primary">Seat {selectedSeat.seat_number}</h3>
                <button 
                  onClick={() => setSelectedSeat(null)}
                  className="material-symbols-outlined text-on-surface-variant hover:text-primary"
                >
                  close
                </button>
              </div>

              {/* Seat Details */}
              <div className="space-y-lg text-sm">
                <div className="grid grid-cols-2 gap-md p-md bg-surface-container-low rounded-lg border">
                  <div>
                    <span className="text-xs text-on-surface-variant block font-medium">Row / Column</span>
                    <span className="font-bold text-primary">{selectedSeat.row} / {selectedSeat.col}</span>
                  </div>
                  <div>
                    <span className="text-xs text-on-surface-variant block font-medium">Active Shift</span>
                    <span className="font-bold text-primary">{selectedSeat.shifts?.name || "None"}</span>
                  </div>
                </div>

                {/* Occupied State */}
                {selectedSeat.status === "occupied" && selectedSeat.student ? (
                  <div className="space-y-md border border-green-200 bg-green-50/30 p-md rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold uppercase text-green-700">Occupied By</span>
                      <span className="w-2.5 h-2.5 rounded-full bg-green-500 block"></span>
                    </div>
                    <div>
                      <p className="font-bold text-primary text-base">{selectedSeat.student.name}</p>
                      <p className="text-xs text-on-surface-variant">Phone: {selectedSeat.student.phone}</p>
                    </div>
                    <div className="flex gap-md pt-xs">
                      <button 
                        onClick={() => setShowSwapModal(true)}
                        className="flex-1 py-2 border border-outline text-primary text-xs font-bold rounded hover:bg-surface-container"
                      >
                        Swap Student
                      </button>
                      <button 
                        onClick={() => handleUpdateStatus("available")}
                        disabled={updating}
                        className="flex-1 py-2 bg-red-500 text-white text-xs font-bold rounded hover:bg-red-600 disabled:opacity-50"
                      >
                        Make Available
                      </button>
                    </div>
                  </div>
                ) : (
                  // Vacant/Reserved State
                  <div className="space-y-lg">
                    <div className="p-md bg-surface-container-low rounded-lg border space-y-md">
                      <span className="text-xs font-bold uppercase block text-on-surface-variant">Assign Student</span>
                      {unassignedStudents.length === 0 ? (
                        <p className="text-xs text-on-surface-variant">No active students without a seat. Add new students first.</p>
                      ) : (
                        <div className="flex gap-sm">
                          <select 
                            className="flex-1 px-sm py-2 border rounded text-sm bg-white"
                            value={assignStudentId}
                            onChange={(e) => setAssignStudentId(e.target.value)}
                          >
                            <option value="">Select student...</option>
                            {unassignedStudents.map(s => (
                              <option key={s.id} value={s.id}>{s.name} ({s.phone})</option>
                            ))}
                          </select>
                          <button 
                            onClick={handleAssignSeat}
                            disabled={!assignStudentId || updating}
                            className="bg-primary hover:bg-slate-800 text-white px-md py-2 rounded text-xs font-semibold disabled:opacity-50"
                          >
                            Assign
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="space-y-sm">
                      <span className="text-xs font-bold uppercase block text-on-surface-variant">Quick Actions</span>
                      <div className="grid grid-cols-2 gap-sm">
                        <button 
                          onClick={() => handleUpdateStatus("available")}
                          className="py-2 border border-red-200 text-red-700 bg-red-50 hover:bg-red-100 rounded text-xs font-semibold"
                        >
                          Mark Available (🔴)
                        </button>
                        <button 
                          onClick={() => handleUpdateStatus("reserved")}
                          className="py-2 border border-yellow-200 text-yellow-700 bg-yellow-50 hover:bg-yellow-100 rounded text-xs font-semibold"
                        >
                          Mark Reserved (🟡)
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="border-t border-outline-variant/30 pt-md">
              <button 
                onClick={() => setSelectedSeat(null)}
                className="w-full py-2 bg-primary-container text-white rounded font-semibold text-sm hover:opacity-90"
              >
                Close Panel
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Swap Seat Modal Overlay */}
      {showSwapModal && selectedSeat?.student && (
        <div className="fixed inset-0 bg-primary/45 backdrop-blur-sm z-50 flex items-center justify-center p-md">
          <div className="bg-white p-lg md:p-xl rounded-xl max-w-md w-full border border-outline-variant shadow-2xl space-y-md">
            <h3 className="text-lg font-bold text-primary">Swap Seat {selectedSeat.seat_number}</h3>
            <p className="text-sm text-on-surface-variant">
              Select another active student to swap seat assignments with <strong>{selectedSeat.student.name}</strong>.
            </p>
            <div className="space-y-lg">
              <select 
                className="w-full px-md py-2 border rounded-lg text-sm bg-white"
                value={swapTargetStudentId}
                onChange={(e) => setSwapTargetStudentId(e.target.value)}
              >
                <option value="">Select student to swap with...</option>
                {assignedStudents.map(s => (
                  <option key={s.id} value={s.id}>{s.name} (Seat ID: {s.seat_id})</option>
                ))}
              </select>
              <div className="flex gap-sm">
                <button 
                  onClick={() => setShowSwapModal(false)}
                  className="flex-1 py-2 border rounded font-semibold text-xs hover:bg-surface-container"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSwapSeat}
                  disabled={!swapTargetStudentId || updating}
                  className="flex-1 py-2 bg-secondary text-white rounded font-semibold text-xs hover:opacity-90 disabled:opacity-50"
                >
                  Confirm Swap
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
