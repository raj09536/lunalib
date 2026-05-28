"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function ManualStudentRegister() {
  const router = useRouter();
  const [libraryId, setLibraryId] = useState<string | null>(null);
  const [seats, setSeats] = useState<any[]>([]);
  const [shifts, setShifts] = useState<any[]>([]);
  const [activeStudents, setActiveStudents] = useState<any[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [seatId, setSeatId] = useState("");
  const [shiftId, setShiftId] = useState("");
  
  // File upload states
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [idFile, setIdFile] = useState<File | null>(null);
  const [idProofUrl, setIdProofUrl] = useState("");

  useEffect(() => {
    async function loadRegistrationOptions() {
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

        // Fetch ALL seats for the library
        const { data: librarySeats } = await supabase
          .from("seats")
          .select("id, seat_number")
          .eq("library_id", library.id);

        // Fetch active students to compute dynamic availability
        const { data: currentStudents } = await supabase
          .from("students")
          .select("seat_id, shift_id")
          .eq("library_id", library.id)
          .eq("status", "active");

        // Fetch shifts
        const { data: libraryShifts } = await supabase
          .from("shifts")
          .select("id, name")
          .eq("library_id", library.id);

        setSeats(librarySeats || []);
        setActiveStudents(currentStudents || []);
        setShifts(libraryShifts || []);

      } catch (e) {
        console.error("Error loading registration choices:", e);
      } finally {
        setLoadingOptions(false);
      }
    }
    loadRegistrationOptions();
  }, []);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPhotoFile(file);
      
      const fileData = new FormData();
      fileData.append("file", file);
      fileData.append("folder", `lunalib/students/photos`);

      try {
        const res = await fetch("/api/upload", {
          method: "POST",
          body: fileData,
        });
        const upload = await res.json();
        if (res.ok && upload.url) {
          setPhotoUrl(upload.url);
        }
      } catch (err) {
        console.error("Profile photo upload failed:", err);
      }
    }
  };

  const handleIdChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setIdFile(file);
      
      const fileData = new FormData();
      fileData.append("file", file);
      fileData.append("folder", `lunalib/students/ids`);

      try {
        const res = await fetch("/api/upload", {
          method: "POST",
          body: fileData,
        });
        const upload = await res.json();
        if (res.ok && upload.url) {
          setIdProofUrl(upload.url);
        }
      } catch (err) {
        console.error("ID proof upload failed:", err);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!libraryId) return;

    setLoadingSubmit(true);
    setError(null);

    try {
      // 1. Create Auth user via secure API route
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      
      if (!token) {
        throw new Error("Session expired. Please login again.");
      }

      const authRes = await fetch("/api/admin/create-student-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          name: fullName,
          phone,
        }),
      });

      const authData = await authRes.json();
      if (!authRes.ok || authData.error) {
        throw new Error(authData.error || "Failed to create student account.");
      }

      // 2. Insert student row
      const { data: student, error: studentErr } = await supabase
        .from("students")
        .insert({
          library_id: libraryId,
          user_id: authData.userId,
          name: fullName,
          phone: phone,
          email: email.trim().toLowerCase(),
          guardian_name: guardianName,
          guardian_phone: guardianPhone,
          photo_url: photoUrl || null,
          id_proof_url: idProofUrl || null,
          seat_id: seatId || null,
          shift_id: shiftId || null,
          status: "active",
          joined_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (studentErr || !student) throw studentErr;

      // 3. If seat is assigned, update seat status to occupied
      if (seatId) {
        const { error: seatErr } = await supabase
          .from("seats")
          .update({ status: "occupied" })
          .eq("id", seatId);
        
        if (seatErr) throw seatErr;
      }

      router.push("/dashboard/students");
    } catch (err: any) {
      setError(err.message || "Failed to register student.");
    } finally {
      setLoadingSubmit(false);
    }
  };

  if (loadingOptions) {
    return (
      <div className="flex justify-center items-center h-96">
        <span className="material-symbols-outlined text-secondary text-5xl animate-spin">progress_activity</span>
      </div>
    );
  }

  const availableSeats = seats.filter(seat => {
    if (!shiftId) return true; // If no shift selected, show all seats
    // A seat is occupied if an active student has this seat_id AND the selected shift_id
    const isOccupied = activeStudents.some(s => s.seat_id === seat.id && s.shift_id === shiftId);
    return !isOccupied;
  });

  return (
    <div className="space-y-xl max-w-xl mx-auto bg-white p-lg md:p-xl rounded-xl border border-outline-variant/30 shadow-sm">
      {/* Header */}
      <div className="flex justify-between items-center border-b border-outline-variant/30 pb-sm">
        <div>
          <h1 className="text-2xl font-bold text-primary">Register Student</h1>
          <p className="text-xs text-on-surface-variant">Add a new student manually to your database.</p>
        </div>
        <Link href="/dashboard/students" className="text-sm font-semibold text-secondary hover:underline">
          Back to list
        </Link>
      </div>

      {error && (
        <div className="p-md bg-error-container text-on-error-container rounded-lg text-sm border border-error/10 flex items-center gap-sm">
          <span className="material-symbols-outlined text-base">error</span>
          <span>{error}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-lg">
        {/* Profile Details */}
        <section className="space-y-md">
          <div className="flex items-center gap-xs border-b border-outline-variant/30 pb-xs">
            <span className="material-symbols-outlined text-secondary text-[20px]">person</span>
            <h3 className="text-xs font-semibold text-primary uppercase tracking-wider">Student Profile</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
            <div className="space-y-xs">
              <label className="text-xs font-semibold text-on-surface-variant">Full Name</label>
              <input 
                className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-surface-container-lowest focus:border-secondary focus:ring-1 focus:ring-secondary"
                placeholder="Enter full name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div className="space-y-xs">
              <label className="text-xs font-semibold text-on-surface-variant">Mobile Number</label>
              <input 
                className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-surface-container-lowest focus:border-secondary focus:ring-1 focus:ring-secondary"
                placeholder="Enter mobile number"
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div className="space-y-xs">
              <label className="text-xs font-semibold text-on-surface-variant">Email Address</label>
              <input 
                className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-surface-container-lowest focus:border-secondary focus:ring-1 focus:ring-secondary"
                placeholder="student@email.com"
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-xs">
              <label className="text-xs font-semibold text-on-surface-variant">Create Password</label>
              <input 
                className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-surface-container-lowest focus:border-secondary focus:ring-1 focus:ring-secondary"
                placeholder="Min. 6 characters"
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>
        </section>

        {/* Guardian details */}
        <section className="space-y-md">
          <div className="flex items-center gap-xs border-b border-outline-variant/30 pb-xs">
            <span className="material-symbols-outlined text-secondary text-[20px]">family_restroom</span>
            <h3 className="text-xs font-semibold text-primary uppercase tracking-wider">Guardian Info</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
            <div className="space-y-xs">
              <label className="text-xs font-semibold text-on-surface-variant">Guardian Name</label>
              <input 
                className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-surface-container-lowest focus:border-secondary focus:ring-1 focus:ring-secondary"
                placeholder="Guardian name"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
              />
            </div>
            <div className="space-y-xs">
              <label className="text-xs font-semibold text-on-surface-variant">Guardian Phone</label>
              <input 
                className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-surface-container-lowest focus:border-secondary focus:ring-1 focus:ring-secondary"
                placeholder="Guardian mobile number"
                type="tel"
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
              />
            </div>
          </div>
        </section>

        {/* Seat allocation & Shift */}
        <section className="space-y-md">
          <div className="flex items-center gap-xs border-b border-outline-variant/30 pb-xs">
            <span className="material-symbols-outlined text-secondary text-[20px]">event_seat</span>
            <h3 className="text-xs font-semibold text-primary uppercase tracking-wider">Seat & Shift Allocation</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
            <div className="space-y-xs">
              <label className="text-xs font-semibold text-on-surface-variant">Assign Shift</label>
              <select 
                className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-white focus:border-secondary focus:ring-1 focus:ring-secondary"
                value={shiftId}
                onChange={(e) => setShiftId(e.target.value)}
              >
                <option value="">Choose shift...</option>
                {shifts.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-xs">
              <label className="text-xs font-semibold text-on-surface-variant">
                Assign Seat
                {availableSeats.length > 0 && (
                  <span className="ml-xs font-normal text-secondary">({availableSeats.length} vacant)</span>
                )}
              </label>
              {availableSeats.length === 0 ? (
                <div className="w-full px-md py-2 border border-outline-variant rounded-lg text-xs text-on-surface-variant bg-surface-container-low flex items-center gap-xs">
                  <span className="material-symbols-outlined text-sm text-outline">info</span>
                  {seats.length === 0 ? "No seats created — go to Seat Management first" : "No vacant seats for this shift"}
                </div>
              ) : (
                <select 
                  className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-white focus:border-secondary focus:ring-1 focus:ring-secondary"
                  value={seatId}
                  onChange={(e) => setSeatId(e.target.value)}
                >
                  <option value="">Choose vacant seat... (optional)</option>
                  {availableSeats.map(s => (
                    <option key={s.id} value={s.id}>Seat {s.seat_number}</option>
                  ))}
                </select>
              )}
            </div>
          </div>
        </section>

        {/* Files Upload section */}
        <section className="space-y-md">
          <div className="flex items-center gap-xs border-b border-outline-variant/30 pb-xs">
            <span className="material-symbols-outlined text-secondary text-[20px]">cloud_upload</span>
            <h3 className="text-xs font-semibold text-primary uppercase tracking-wider">Upload Documents</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
            <div className="space-y-xs">
              <label className="text-xs font-semibold text-on-surface-variant">Student Photo</label>
              <div className="relative group border-2 border-dashed border-outline-variant rounded-lg bg-surface-container-low p-md flex flex-col items-center justify-center cursor-pointer hover:border-secondary hover:bg-surface-container transition-all min-h-[120px]">
                <input 
                  type="file" 
                  className="absolute inset-0 opacity-0 cursor-pointer z-10"
                  onChange={handlePhotoChange} 
                  accept="image/*"
                />
                {photoFile ? (
                  <div className="flex flex-col items-center gap-2">
                    <img src={URL.createObjectURL(photoFile)} alt="Preview" className="w-20 h-20 object-cover rounded-full border-2 border-secondary shadow-sm" />
                    <p className="text-[11px] font-semibold text-primary text-center leading-tight truncate w-32">{photoFile.name}</p>
                    <p className="text-[10px] text-on-surface-variant hover:text-secondary underline relative z-20">Change Photo</p>
                  </div>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-on-surface-variant text-2xl mb-1 group-hover:text-secondary">add_a_photo</span>
                    <p className="text-xs font-bold text-on-surface-variant group-hover:text-primary text-center">Student Photo</p>
                    <p className="text-[10px] text-on-primary-container mt-1">JPEG, PNG</p>
                  </>
                )}
              </div>
            </div>
            <div className="space-y-xs">
              <label className="text-xs font-semibold text-on-surface-variant">ID Proof Document</label>
              <div className="relative group border-2 border-dashed border-outline-variant rounded-lg bg-surface-container-low p-md flex flex-col items-center justify-center cursor-pointer hover:border-secondary hover:bg-surface-container transition-all min-h-[120px]">
                <input 
                  type="file" 
                  className="absolute inset-0 opacity-0 cursor-pointer z-10"
                  onChange={handleIdChange} 
                  accept="image/*,application/pdf"
                />
                {idFile ? (
                  <div className="flex flex-col items-center gap-2">
                    {idFile.type.startsWith("image/") ? (
                      <img src={URL.createObjectURL(idFile)} alt="ID Preview" className="w-auto h-20 object-contain border border-outline-variant rounded shadow-sm" />
                    ) : (
                      <span className="material-symbols-outlined text-[32px] text-error">picture_as_pdf</span>
                    )}
                    <p className="text-[11px] font-semibold text-primary text-center mt-1 truncate w-32">{idFile.name}</p>
                    <p className="text-[10px] text-on-surface-variant hover:text-secondary underline relative z-20">Change ID</p>
                  </div>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-on-surface-variant text-2xl mb-1 group-hover:text-secondary">badge</span>
                    <p className="text-xs font-bold text-on-surface-variant group-hover:text-primary text-center">ID Proof Document</p>
                    <p className="text-[10px] text-on-primary-container mt-1">JPEG, PNG, PDF</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Action Button */}
        <button 
          type="submit" 
          disabled={loadingSubmit}
          className="w-full py-3 bg-primary text-on-primary font-bold rounded-lg hover:bg-slate-800 transition-all flex items-center justify-center gap-xs disabled:opacity-50"
        >
          <span>{loadingSubmit ? "Saving Details..." : "Register Student"}</span>
          <span className="material-symbols-outlined text-sm">save</span>
        </button>
      </form>
    </div>
  );
}
