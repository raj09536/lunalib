"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { supabase } from "@/lib/supabase";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ownerId, setOwnerId] = useState<string | null>(null);

  // Step 1: Library Info
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = useState("");

  // Step 2: Timings & Shifts
  const [shifts, setShifts] = useState([
    { name: "Morning Shift", start_time: "06:00", end_time: "12:00" },
    { name: "Evening Shift", start_time: "12:00", end_time: "18:00" },
    { name: "Full Day", start_time: "06:00", end_time: "22:00" },
  ]);

  // Step 3: Seat Layout
  const [rows, setRows] = useState(5);
  const [cols, setCols] = useState(6);

  // Step 4: Subscription Plan
  const [selectedPlan, setSelectedPlan] = useState<"starter" | "growth" | "pro">("starter");

  useEffect(() => {
    async function checkAuth() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      // Get owner ID
      const { data: owner } = await supabase
        .from("library_owners")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (owner) {
        setOwnerId(owner.id);
      }
    }
    checkAuth();
  }, [router]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPhotoFile(file);
      
      // Upload to Cloudinary via server API
      const fileData = new FormData();
      fileData.append("file", file);
      fileData.append("folder", "lunalib/libraries");

      try {
        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: fileData,
        });
        const uploadData = await uploadRes.json();
        if (uploadRes.ok && uploadData.url) {
          setPhotoUrl(uploadData.url);
        }
      } catch (err) {
        console.error("Cloudinary library upload failed:", err);
      }
    }
  };

  const handleStep1Submit = (e: React.FormEvent) => {
    e.preventDefault();
    setStep(2);
  };

  const handleStep2Submit = (e: React.FormEvent) => {
    e.preventDefault();
    setStep(3);
  };

  const handleStep3Submit = (e: React.FormEvent) => {
    e.preventDefault();
    setStep(4);
  };

  const handleCompleteOnboarding = async () => {
    if (!ownerId) {
      setError("Owner profile not found. Please log in again.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // 1. Insert Library details
      const { data: library, error: libErr } = await supabase
        .from("libraries")
        .insert({
          owner_id: ownerId,
          name,
          address,
          city,
          lat: lat ? parseFloat(lat) : null,
          lng: lng ? parseFloat(lng) : null,
          photos: photoUrl ? [photoUrl] : [],
          timings: { open: "06:00", close: "22:00" },
          status: "active",
        })
        .select()
        .single();

      if (libErr || !library) throw libErr;

      // 2. Insert Shifts
      const shiftsToInsert = shifts.map(s => ({
        library_id: library.id,
        name: s.name,
        start_time: `${s.start_time}:00`,
        end_time: `${s.end_time}:00`,
      }));

      const { data: insertedShifts, error: shiftErr } = await supabase
        .from("shifts")
        .insert(shiftsToInsert)
        .select();

      if (shiftErr || !insertedShifts) throw shiftErr;

      // 3. Auto-generate Seats grid and link to shifts
      const seatsToInsert = [];
      const primaryShiftId = insertedShifts[0]?.id || null;

      for (let r = 1; r <= rows; r++) {
        for (let c = 1; c <= cols; c++) {
          const seatNum = `${String.fromCharCode(64 + r)}-${c}`; // e.g. A-1, B-2
          seatsToInsert.push({
            library_id: library.id,
            seat_number: seatNum,
            row: r,
            col: c,
            shift_id: primaryShiftId,
            status: "available",
          });
        }
      }

      const { error: seatErr } = await supabase
        .from("seats")
        .insert(seatsToInsert);

      if (seatErr) throw seatErr;

      // 4. Create local subscription record (using test status)
      const seatLimitMap = { starter: 30, growth: 75, pro: 150 };
      const { error: subErr } = await supabase
        .from("subscriptions")
        .insert({
          library_id: library.id,
          plan: selectedPlan,
          razorpay_sub_id: `sub_test_${Math.random().toString(36).substring(7)}`,
          status: "active",
          seat_limit: seatLimitMap[selectedPlan],
          current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days trial
        });

      if (subErr) throw subErr;

      // Redirect to main dashboard
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Failed to complete onboarding.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-background text-on-surface min-h-screen py-xxl px-margin-mobile flex justify-center items-center">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" />
      <div className="max-w-2xl w-full bg-white rounded-xl shadow-md border border-outline-variant p-lg md:p-xxl space-y-xl">
        
        {/* Step Indicator Header */}
        <div className="flex items-center justify-between border-b border-outline-variant/30 pb-md">
          <div>
            <h1 className="text-2xl font-bold text-primary">Library Onboarding</h1>
            <p className="text-xs text-on-surface-variant">Set up your study library in minutes</p>
          </div>
          <div className="flex gap-xs items-center">
            {[1, 2, 3, 4].map(s => (
              <div 
                key={s} 
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  step === s 
                    ? "bg-secondary text-white" 
                    : step > s 
                      ? "bg-primary text-white" 
                      : "bg-surface-container text-on-surface-variant"
                }`}
              >
                {s}
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div className="p-md bg-error-container text-on-error-container rounded-lg text-sm border border-error/10 flex items-center gap-sm">
            <span className="material-symbols-outlined text-base">error</span>
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: Library details */}
        {step === 1 && (
          <form className="space-y-lg" onSubmit={handleStep1Submit}>
            <div className="space-y-sm">
              <h2 className="text-lg font-bold text-primary">Step 1: Library Profile Details</h2>
              <p className="text-xs text-on-surface-variant">Fill in the basic directory information for your library setup.</p>
            </div>
            <div className="space-y-md">
              <div className="space-y-xs">
                <label className="text-xs font-semibold text-on-surface-variant">Library Name</label>
                <input 
                  className="w-full px-md py-2 border border-outline-variant rounded-lg focus:ring-2 focus:ring-secondary/20 focus:border-secondary outline-none text-sm bg-surface-container-lowest" 
                  placeholder="Sunrise Study Library"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-xs">
                <label className="text-xs font-semibold text-on-surface-variant">Street Address</label>
                <input 
                  className="w-full px-md py-2 border border-outline-variant rounded-lg focus:ring-2 focus:ring-secondary/20 focus:border-secondary outline-none text-sm bg-surface-container-lowest" 
                  placeholder="Dattiyana Road, Chandpur"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
                <div className="space-y-xs">
                  <label className="text-xs font-semibold text-on-surface-variant">City</label>
                  <input 
                    className="w-full px-md py-2 border border-outline-variant rounded-lg focus:ring-2 focus:ring-secondary/20 focus:border-secondary outline-none text-sm bg-surface-container-lowest" 
                    placeholder="Bijnor"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
                <div className="space-y-xs">
                  <label className="text-xs font-semibold text-on-surface-variant">GPS Latitude</label>
                  <input 
                    className="w-full px-md py-2 border border-outline-variant rounded-lg focus:ring-2 focus:ring-secondary/20 focus:border-secondary outline-none text-sm bg-surface-container-lowest" 
                    placeholder="29.1356"
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                  />
                </div>
                <div className="space-y-xs">
                  <label className="text-xs font-semibold text-on-surface-variant">GPS Longitude</label>
                  <input 
                    className="w-full px-md py-2 border border-outline-variant rounded-lg focus:ring-2 focus:ring-secondary/20 focus:border-secondary outline-none text-sm bg-surface-container-lowest" 
                    placeholder="78.2718"
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-xs">
                <label className="text-xs font-semibold text-on-surface-variant">Library Photo</label>
                <div className="relative group border border-dashed border-outline-variant rounded-lg bg-surface-container-low p-md flex flex-col items-center justify-center cursor-pointer">
                  <input 
                    type="file" 
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={handlePhotoUpload} 
                    accept="image/*"
                  />
                  <span className="material-symbols-outlined text-outline text-[32px] mb-xs">add_a_photo</span>
                  <p className="text-sm font-semibold text-on-surface-variant">
                    {photoFile ? `Selected: ${photoFile.name}` : "Upload a photo of your reading room"}
                  </p>
                </div>
              </div>
            </div>
            <button type="submit" className="w-full py-3 bg-primary text-on-primary font-bold rounded-lg hover:bg-slate-800 transition-all flex items-center justify-center gap-sm">
              <span>Next Step: Timings & Shifts</span>
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </form>
        )}

        {/* STEP 2: Shift Setup */}
        {step === 2 && (
          <form className="space-y-lg" onSubmit={handleStep2Submit}>
            <div className="space-y-sm">
              <h2 className="text-lg font-bold text-primary">Step 2: Operating Timings & Shifts</h2>
              <p className="text-xs text-on-surface-variant">Define study slots for student seat allocations.</p>
            </div>
            <div className="space-y-md">
              {shifts.map((s, idx) => (
                <div key={idx} className="p-md bg-surface-container-low rounded-lg border border-outline-variant/30 grid grid-cols-1 md:grid-cols-3 gap-md items-end">
                  <div className="space-y-xs">
                    <label className="text-xs font-semibold text-on-surface-variant">Shift Name</label>
                    <input 
                      className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-white"
                      value={s.name}
                      onChange={(e) => {
                        const newShifts = [...shifts];
                        newShifts[idx].name = e.target.value;
                        setShifts(newShifts);
                      }}
                    />
                  </div>
                  <div className="space-y-xs">
                    <label className="text-xs font-semibold text-on-surface-variant">Start Time</label>
                    <input 
                      type="time"
                      className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-white"
                      value={s.start_time}
                      onChange={(e) => {
                        const newShifts = [...shifts];
                        newShifts[idx].start_time = e.target.value;
                        setShifts(newShifts);
                      }}
                    />
                  </div>
                  <div className="space-y-xs">
                    <label className="text-xs font-semibold text-on-surface-variant">End Time</label>
                    <input 
                      type="time"
                      className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-white"
                      value={s.end_time}
                      onChange={(e) => {
                        const newShifts = [...shifts];
                        newShifts[idx].end_time = e.target.value;
                        setShifts(newShifts);
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="flex gap-md">
              <button type="button" onClick={() => setStep(1)} className="flex-1 py-3 border border-outline text-primary font-bold rounded-lg hover:bg-surface-container transition-all">
                Back
              </button>
              <button type="submit" className="flex-1 py-3 bg-primary text-on-primary font-bold rounded-lg hover:bg-slate-800 transition-all flex items-center justify-center gap-sm">
                <span>Next Step: Seat Layout</span>
                <span className="material-symbols-outlined text-sm">arrow_forward</span>
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: Seat Layout */}
        {step === 3 && (
          <form className="space-y-lg" onSubmit={handleStep3Submit}>
            <div className="space-y-sm">
              <h2 className="text-lg font-bold text-primary">Step 3: Define Seat Layout Grid</h2>
              <p className="text-xs text-on-surface-variant">Enter rows and columns to generate seat coordinates (e.g., A-1, B-2).</p>
            </div>
            <div className="grid grid-cols-2 gap-md p-md bg-surface-container-low rounded-lg border border-outline-variant/30">
              <div className="space-y-xs">
                <label className="text-xs font-semibold text-on-surface-variant">Number of Rows</label>
                <input 
                  type="number"
                  min="1"
                  max="20"
                  className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-white"
                  value={rows}
                  onChange={(e) => setRows(parseInt(e.target.value) || 1)}
                />
              </div>
              <div className="space-y-xs">
                <label className="text-xs font-semibold text-on-surface-variant">Number of Columns</label>
                <input 
                  type="number"
                  min="1"
                  max="20"
                  className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-white"
                  value={cols}
                  onChange={(e) => setCols(parseInt(e.target.value) || 1)}
                />
              </div>
            </div>
            
            {/* Visual Seat Preview Grid */}
            <div className="space-y-sm">
              <span className="text-xs font-semibold text-on-surface-variant">Seat Grid Preview ({rows * cols} seats total)</span>
              <div className="max-h-48 overflow-auto border border-outline-variant/30 rounded-lg p-sm bg-surface-container-low flex flex-col gap-xs">
                {[...Array(rows)].map((_, r) => (
                  <div key={r} className="flex gap-xs justify-center">
                    {[...Array(cols)].map((_, c) => (
                      <div key={c} className="w-8 h-8 rounded border border-outline-variant/50 bg-white text-[10px] flex items-center justify-center font-bold text-secondary-fixed-dim select-none">
                        {String.fromCharCode(65 + r)}{c + 1}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-md">
              <button type="button" onClick={() => setStep(2)} className="flex-1 py-3 border border-outline text-primary font-bold rounded-lg hover:bg-surface-container transition-all">
                Back
              </button>
              <button type="submit" className="flex-1 py-3 bg-primary text-on-primary font-bold rounded-lg hover:bg-slate-800 transition-all flex items-center justify-center gap-sm">
                <span>Next: Subscription Plan</span>
                <span className="material-symbols-outlined text-sm">arrow_forward</span>
              </button>
            </div>
          </form>
        )}

        {/* STEP 4: Subscription Plan & Payment */}
        {step === 4 && (
          <div className="space-y-lg">
            <div className="space-y-sm">
              <h2 className="text-lg font-bold text-primary">Step 4: Subscription Plan Selection</h2>
              <p className="text-xs text-on-surface-variant">Choose your seat-tier limit. Your subscription manages billing limits automatically.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
              <div 
                onClick={() => setSelectedPlan("starter")}
                className={`p-md rounded-lg border-2 cursor-pointer flex flex-col justify-between transition-all ${
                  selectedPlan === "starter" ? "border-secondary bg-secondary/5" : "border-outline-variant hover:border-secondary/50 bg-white"
                }`}
              >
                <div className="space-y-xs">
                  <h3 className="font-bold text-primary">Starter</h3>
                  <p className="text-xs text-on-surface-variant">Up to 30 seats</p>
                </div>
                <p className="text-xl font-bold text-secondary mt-lg">₹299/mo</p>
              </div>
              <div 
                onClick={() => setSelectedPlan("growth")}
                className={`p-md rounded-lg border-2 cursor-pointer flex flex-col justify-between transition-all ${
                  selectedPlan === "growth" ? "border-secondary bg-secondary/5" : "border-outline-variant hover:border-secondary/50 bg-white"
                }`}
              >
                <div className="space-y-xs">
                  <h3 className="font-bold text-primary">Growth</h3>
                  <p className="text-xs text-on-surface-variant">Up to 75 seats</p>
                </div>
                <p className="text-xl font-bold text-secondary mt-lg">₹599/mo</p>
              </div>
              <div 
                onClick={() => setSelectedPlan("pro")}
                className={`p-md rounded-lg border-2 cursor-pointer flex flex-col justify-between transition-all ${
                  selectedPlan === "pro" ? "border-secondary bg-secondary/5" : "border-outline-variant hover:border-secondary/50 bg-white"
                }`}
              >
                <div className="space-y-xs">
                  <h3 className="font-bold text-primary">Pro</h3>
                  <p className="text-xs text-on-surface-variant">Up to 150 seats</p>
                </div>
                <p className="text-xl font-bold text-secondary mt-lg">₹999/mo</p>
              </div>
            </div>

            <div className="flex gap-md pt-lg">
              <button onClick={() => setStep(3)} className="flex-1 py-3 border border-outline text-primary font-bold rounded-lg hover:bg-surface-container transition-all">
                Back
              </button>
              <button 
                onClick={handleCompleteOnboarding}
                disabled={loading}
                className="flex-1 py-3 bg-secondary text-white font-bold rounded-lg hover:opacity-90 transition-all flex items-center justify-center gap-sm disabled:opacity-50"
              >
                <span>{loading ? "Activating Space..." : "Complete Setup & Trial"}</span>
                <span className="material-symbols-outlined text-sm">done_all</span>
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
