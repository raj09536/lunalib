"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function StudentSelfRegistration() {
  const params = useParams();
  const router = useRouter();
  const libraryId = params.libraryId as string;

  const [libraryName, setLibraryName] = useState<string | null>(null);
  const [actualLibraryId, setActualLibraryId] = useState<string | null>(null);
  const [loadingLibrary, setLoadingLibrary] = useState(true);
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Form states
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [idFile, setIdFile] = useState<File | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [shifts, setShifts] = useState<any[]>([]);
  const [selectedShift, setSelectedShift] = useState("");
  const [seats, setSeats] = useState<any[]>([]);
  const [selectedSeat, setSelectedSeat] = useState("");
  const [loadingSeats, setLoadingSeats] = useState(false);

  useEffect(() => {
    async function fetchLibrary() {
      if (!libraryId) return;
      try {
        const response = await fetch(`/api/library/verify?code=${libraryId}`);
        const data = await response.json();

        if (!response.ok || data.error) {
          setError(data.error || "Invalid Library ID. Please check the registration link.");
        } else {
          setLibraryName(data.name);
          setActualLibraryId(data.id);
          if (data.shifts) {
            setShifts(data.shifts);
          }
        }
      } catch (err) {
        setError("Error fetching library details.");
      } finally {
        setLoadingLibrary(false);
      }
    }
    fetchLibrary();
  }, [libraryId]);

  // Fetch available seats when a shift is selected
  useEffect(() => {
    async function fetchSeats() {
      if (!actualLibraryId || !selectedShift) {
        setSeats([]);
        return;
      }
      setLoadingSeats(true);
      setSelectedSeat("");
      try {
        const res = await fetch(`/api/available-seats?library_id=${actualLibraryId}&shift_id=${selectedShift}`);
        const data = await res.json();
        if (res.ok && data.seats) {
          setSeats(data.seats);
        }
      } catch (err) {
        console.error("Failed to fetch seats:", err);
      } finally {
        setLoadingSeats(false);
      }
    }
    fetchSeats();
  }, [selectedShift, actualLibraryId]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setIdFile(e.target.files[0]);
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setPhotoFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idFile) {
      setError("Please upload an ID proof document.");
      return;
    }
    if (!photoFile) {
      setError("Please upload a passport-size photo.");
      return;
    }
    if (!selectedShift) {
      setError("Please select a study shift.");
      return;
    }
    if (!selectedSeat) {
      setError("Please select an available seat.");
      return;
    }

    setError(null);
    setLoadingSubmit(true);

    try {
      if (!actualLibraryId) {
        setError("Invalid library state.");
        return;
      }

      // 1. Upload ID Proof
      const idFormData = new FormData();
      idFormData.append("file", idFile);
      idFormData.append("folder", `lunalib/students/${actualLibraryId}`);

      const idUploadRes = await fetch("/api/upload", {
        method: "POST",
        body: idFormData,
      });

      const idUploadData = await idUploadRes.json();
      if (!idUploadRes.ok || idUploadData.error) {
        throw new Error(idUploadData.error || "Failed to upload ID proof.");
      }
      const idProofUrl = idUploadData.url;

      // 2. Upload Student Photo
      const photoFormData = new FormData();
      photoFormData.append("file", photoFile);
      photoFormData.append("folder", `lunalib/students/${actualLibraryId}`);

      const photoUploadRes = await fetch("/api/upload", {
        method: "POST",
        body: photoFormData,
      });

      const photoUploadData = await photoUploadRes.json();
      if (!photoUploadRes.ok || photoUploadData.error) {
        throw new Error(photoUploadData.error || "Failed to upload student photo.");
      }
      const photoUrl = photoUploadData.url;

      // 3. Insert Student record via secure API route (bypassing RLS)
      const registerRes = await fetch("/api/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          library_id: actualLibraryId,
          name: fullName,
          phone: phone,
          email: email,
          password: password,
          guardian_name: guardianName,
          guardian_phone: guardianPhone,
          id_proof_url: idProofUrl,
          photo_url: photoUrl,
          shift_id: selectedShift,
          seat_id: selectedSeat,
        }),
      });

      const registerData = await registerRes.json();
      if (!registerRes.ok || registerData.error) {
        throw new Error(registerData.error || "Failed to save registration details.");
      }

      setSuccess(true);
    } catch (err: any) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoadingSubmit(false);
    }
  };

  if (loadingLibrary) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-sm">
          <span className="material-symbols-outlined text-secondary text-5xl animate-spin">progress_activity</span>
          <p className="text-sm text-on-surface-variant font-medium">Verifying library registration link...</p>
        </div>
      </div>
    );
  }

  if (error && !libraryName) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background px-md">
        <div className="max-w-md w-full bg-white p-xxl rounded-xl border border-outline-variant text-center shadow-md">
          <span className="material-symbols-outlined text-error text-6xl mb-md">error_outline</span>
          <h2 className="text-2xl font-bold text-primary mb-xs">Invalid Link</h2>
          <p className="text-on-surface-variant mb-lg">{error}</p>
          <Link href="/" className="inline-block bg-primary text-on-primary px-xl py-sm rounded-lg font-semibold hover:bg-primary-container">
            Go to Homepage
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-background font-sans text-on-background min-h-screen flex items-center justify-center p-0 sm:p-6 lg:p-10 bg-pattern">
      {/* Split Screen Container */}
      <div className="max-w-[1200px] w-full grid grid-cols-1 lg:grid-cols-2 bg-surface-container-lowest sm:rounded-2xl overflow-hidden sm:shadow-2xl border-0 sm:border border-outline-variant/50 min-h-screen sm:min-h-0">
        
        {/* Left Side: Hero Branding */}
        <div className="relative hidden lg:flex flex-col justify-between p-12 bg-primary text-on-primary">
          <div className="absolute inset-0 opacity-20 z-0">
            <img 
              alt="Library Interior" 
              className="w-full h-full object-cover" 
              src="https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&q=80&w=1200"
            />
          </div>
          <div className="relative z-10">
            <Link href="/" className="flex items-center gap-2 mb-10">
              <img src="/luna.logo.png" alt="LunaLib Logo" className="h-8 w-auto object-contain brightness-0 invert" />
              <span className="text-xl font-bold text-white tracking-wide">LunaLib</span>
            </Link>
            <h1 className="text-4xl font-extrabold leading-tight mb-6">Welcome to {libraryName || "our library"}.</h1>
            <p className="text-lg text-on-primary-container max-w-md leading-relaxed">Register your details below to submit your seat application and join our premium reading room.</p>
          </div>
          <div className="relative z-10 flex flex-col gap-4 border-t border-primary-container/30 pt-8 mt-12">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
              <span className="text-sm font-semibold tracking-wide">Reserved Seating & Quiet Study Zones</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
              <span className="text-sm font-semibold tracking-wide">Flexible Shift Timings</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
              <span className="text-sm font-semibold tracking-wide">Real-time Check-ins & Attendance Logs</span>
            </div>
          </div>
        </div>

        {/* Right Side: Registration Form */}
        <div className="p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <img src="/luna.logo.png" alt="LunaLib Logo" className="h-8 w-auto object-contain" />
            <span className="text-2xl font-extrabold text-primary tracking-wide">LunaLib</span>
          </div>
          
          <header className="mb-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-primary mb-2">Student Registration</h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">Complete your details to secure your study space at <strong>{libraryName}</strong>.</p>
          </header>

          {error && (
            <div className="p-4 bg-error-container text-on-error-container rounded-xl text-sm mb-6 border border-error/20 flex items-center gap-3 shadow-sm">
              <span className="material-symbols-outlined text-xl">error</span>
              <span className="font-medium">{error}</span>
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit}>
            {/* Section: Personal Details */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 border-b border-outline-variant/30 pb-1">
                <span className="material-symbols-outlined text-secondary text-lg">person</span>
                <h3 className="text-[11px] font-bold text-primary uppercase tracking-widest">Personal Details</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-on-surface-variant" htmlFor="fullName">Full Name</label>
                  <input 
                    className="w-full px-3 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all text-sm" 
                    id="fullName" 
                    placeholder="Enter your full name" 
                    required 
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-on-surface-variant" htmlFor="phone">Phone Number</label>
                  <input 
                    className="w-full px-3 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all text-sm" 
                    id="phone" 
                    placeholder="Enter mobile number" 
                    required 
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-on-surface-variant" htmlFor="email">Email Address</label>
                  <input 
                    className="w-full px-3 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all text-sm" 
                    id="email" 
                    placeholder="your@email.com" 
                    required 
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-on-surface-variant" htmlFor="password">Create Password</label>
                  <input 
                    className="w-full px-3 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all text-sm" 
                    id="password" 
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

            {/* Section: Guardian Details */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 border-b border-outline-variant/30 pb-1">
                <span className="material-symbols-outlined text-secondary text-lg">family_restroom</span>
                <h3 className="text-[11px] font-bold text-primary uppercase tracking-widest">Guardian Details</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-on-surface-variant" htmlFor="guardianName">Guardian Name</label>
                  <input 
                    className="w-full px-3 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all text-sm" 
                    id="guardianName" 
                    placeholder="Guardian full name" 
                    required 
                    type="text"
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-on-surface-variant" htmlFor="guardianPhone">Guardian Phone</label>
                  <input 
                    className="w-full px-3 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all text-sm" 
                    id="guardianPhone" 
                    placeholder="Guardian phone number" 
                    required 
                    type="tel"
                    value={guardianPhone}
                    onChange={(e) => setGuardianPhone(e.target.value)}
                  />
                </div>
              </div>
            </section>

            {/* Section: Study Preferences */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 border-b border-outline-variant/30 pb-1">
                <span className="material-symbols-outlined text-secondary text-lg">event_seat</span>
                <h3 className="text-[11px] font-bold text-primary uppercase tracking-widest">Study Preferences</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-on-surface-variant" htmlFor="shift">Preferred Shift</label>
                  <div className="relative">
                    <select
                      className="w-full px-3 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all text-sm appearance-none cursor-pointer"
                      id="shift"
                      required
                      value={selectedShift}
                      onChange={(e) => setSelectedShift(e.target.value)}
                    >
                      <option value="" disabled>Select a shift</option>
                      {shifts.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.start_time.slice(0, 5)} - {s.end_time.slice(0, 5)})
                        </option>
                      ))}
                    </select>
                    <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">expand_more</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-on-surface-variant" htmlFor="seat">Available Seat</label>
                  <div className="relative">
                    <select
                      className="w-full px-3 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all text-sm appearance-none cursor-pointer disabled:opacity-50"
                      id="seat"
                      required
                      disabled={!selectedShift || loadingSeats}
                      value={selectedSeat}
                      onChange={(e) => setSelectedSeat(e.target.value)}
                    >
                      <option value="" disabled>
                        {!selectedShift ? "Select a shift first" : loadingSeats ? "Loading seats..." : "Select an available seat"}
                      </option>
                      {seats.map((seat) => (
                        <option key={seat.id} value={seat.id}>
                          Seat {seat.seat_number}
                        </option>
                      ))}
                    </select>
                    <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">expand_more</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Section: Required Documents (Photo & ID side-by-side) */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 border-b border-outline-variant/30 pb-1">
                <span className="material-symbols-outlined text-secondary text-lg">folder_shared</span>
                <h3 className="text-[11px] font-bold text-primary uppercase tracking-widest">Required Documents</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                
                {/* Photo Upload */}
                <div className="group relative flex flex-col items-center justify-center p-4 border-2 border-dashed border-outline-variant rounded-lg bg-surface-container-low hover:bg-surface-container hover:border-secondary transition-all cursor-pointer">
                  <input 
                    className="absolute inset-0 opacity-0 cursor-pointer z-10" 
                    id="photoUpload" 
                    required 
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                  />
                  {photoFile ? (
                    <div className="flex flex-col items-center gap-2">
                      <img src={URL.createObjectURL(photoFile)} alt="Preview" className="w-16 h-16 object-cover rounded-full border-2 border-secondary shadow-sm" />
                      <p className="text-[11px] font-semibold text-primary text-center leading-tight truncate w-32">{photoFile.name}</p>
                      <p className="text-[10px] text-on-surface-variant hover:text-secondary underline relative z-20">Change Photo</p>
                    </div>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-on-surface-variant text-2xl mb-1 group-hover:text-secondary">add_a_photo</span>
                      <p className="text-xs font-bold text-on-surface-variant group-hover:text-primary text-center">
                        Student Photo
                      </p>
                      <p className="text-[10px] text-on-primary-container mt-1">JPEG, PNG</p>
                    </>
                  )}
                </div>

                {/* ID Proof Upload */}
                <div className="group relative flex flex-col items-center justify-center p-4 border-2 border-dashed border-outline-variant rounded-lg bg-surface-container-low hover:bg-surface-container hover:border-secondary transition-all cursor-pointer overflow-hidden">
                  <input 
                    className="absolute inset-0 opacity-0 cursor-pointer z-10" 
                    id="idUpload" 
                    required 
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={handleFileChange}
                  />
                  {idFile ? (
                    <div className="flex flex-col items-center gap-2">
                      {idFile.type.startsWith("image/") ? (
                        <img src={URL.createObjectURL(idFile)} alt="ID Preview" className="w-auto h-16 object-contain border border-outline-variant rounded shadow-sm" />
                      ) : (
                        <span className="material-symbols-outlined text-[32px] text-error">picture_as_pdf</span>
                      )}
                      <p className="text-[11px] font-semibold text-primary text-center mt-1 truncate w-32">{idFile.name}</p>
                      <p className="text-[10px] text-on-surface-variant hover:text-secondary underline relative z-20">Change ID</p>
                    </div>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-on-surface-variant text-2xl mb-1 group-hover:text-secondary">badge</span>
                      <p className="text-xs font-bold text-on-surface-variant group-hover:text-primary text-center">
                        ID Proof Document
                      </p>
                      <p className="text-[10px] text-on-primary-container mt-1">JPEG, PNG, PDF</p>
                    </>
                  )}
                </div>

              </div>
            </section>

            <div className="pt-4">
              <button 
                className="w-full py-4 bg-primary text-on-primary font-bold rounded-xl hover:bg-primary/90 active:scale-[0.98] transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 text-base" 
                type="submit"
                disabled={loadingSubmit}
              >
                <span>{loadingSubmit ? "Submitting..." : "Submit Registration"}</span>
                <span className="material-symbols-outlined text-lg">arrow_forward</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Success Feedback Overlay */}
      {success && (
        <div className="fixed inset-0 bg-primary/40 backdrop-blur-sm z-50 flex items-center justify-center p-md">
          <div className="bg-surface-container-lowest p-xxl rounded-xl max-w-md w-full text-center form-shadow">
            <div className="w-20 h-20 bg-secondary/10 rounded-full flex items-center justify-center mx-auto mb-lg">
              <span className="material-symbols-outlined text-secondary text-[48px]" style={{ fontVariationSettings: "'FILL' 1" }}>task_alt</span>
            </div>
            <h3 className="text-2xl font-bold text-primary mb-sm">Registration Submitted!</h3>
            <p className="text-sm text-on-surface-variant mb-xl">Your application has been received by <strong>{libraryName}</strong>. The administrator will review your ID and contact you once approved to allocate your seat.</p>
            <button 
              className="w-full py-md bg-primary text-on-primary font-semibold rounded-lg hover:bg-primary-container transition-all" 
              onClick={() => router.push("/")}
            >
              Back to Home
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
