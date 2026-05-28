"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function StudentProfile() {
  const [student, setStudent] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  // Form states
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  const fetchStudentProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: studentData, error: studErr } = await supabase
        .from("students")
        .select("id, name, phone, guardian_name, guardian_phone, photo_url, id_proof_url, joined_at")
        .eq("user_id", user.id)
        .single();

      if (studErr || !studentData) throw studErr;

      setStudent(studentData);
      setName(studentData.name);
      setPhone(studentData.phone);
      setGuardianName(studentData.guardian_name || "");
      setGuardianPhone(studentData.guardian_phone || "");
      setPhotoUrl(studentData.photo_url || "");

    } catch (e) {
      console.error("Error loading profile:", e);
      setError("Failed to load profile details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudentProfile();
  }, []);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && student) {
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
          
          // Update immediately in the database
          await supabase
            .from("students")
            .update({ photo_url: upload.url })
            .eq("id", student.id);
        }
      } catch (err) {
        console.error("Failed to upload photo:", err);
      }
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;

    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      const { error } = await supabase
        .from("students")
        .update({
          name,
          phone,
          guardian_name: guardianName,
          guardian_phone: guardianPhone,
        })
        .eq("id", student.id);

      if (error) throw error;
      
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
      await fetchStudentProfile();
    } catch (err: any) {
      setError(err.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <span className="material-symbols-outlined text-secondary text-5xl animate-spin">progress_activity</span>
      </div>
    );
  }

  return (
    <div className="space-y-xl max-w-xl mx-auto bg-white p-lg md:p-xl rounded-xl border border-outline-variant/30 shadow-sm">
      {/* Header */}
      <div className="border-b border-outline-variant/30 pb-sm">
        <h1 className="text-2xl font-bold text-primary">My Profile</h1>
        <p className="text-xs text-on-surface-variant">Update your personal contact details and profile picture.</p>
      </div>

      {error && (
        <div className="p-md bg-error-container text-on-error-container rounded-lg text-sm border border-error/10 flex items-center gap-sm">
          <span className="material-symbols-outlined text-base">error</span>
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-md bg-green-50 text-green-800 rounded-lg text-sm border border-green-200 flex items-center gap-sm">
          <span className="material-symbols-outlined text-base">check_circle</span>
          <span>Profile updated successfully!</span>
        </div>
      )}

      <form onSubmit={handleSaveProfile} className="space-y-lg">
        {/* Photo Uploader */}
        <div className="flex flex-col items-center space-y-md">
          <div className="w-24 h-24 rounded-full bg-secondary-fixed text-secondary flex items-center justify-center font-bold text-3xl overflow-hidden border-2 border-secondary relative group">
            {photoUrl ? (
              <img src={photoUrl} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              name.charAt(0).toUpperCase()
            )}
            <div className="absolute inset-0 bg-primary/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer">
              <span className="material-symbols-outlined text-white text-xl">upload</span>
            </div>
            <input 
              type="file" 
              className="absolute inset-0 opacity-0 cursor-pointer"
              onChange={handlePhotoUpload} 
              accept="image/*"
            />
          </div>
          <span className="text-[10px] text-on-surface-variant uppercase font-bold tracking-wider">Click photo to change avatar</span>
        </div>

        {/* Personal Details */}
        <div className="space-y-md">
          <div className="space-y-xs">
            <label className="text-xs font-semibold text-on-surface-variant">Full Name</label>
            <input 
              className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-surface-container-lowest focus:border-secondary focus:ring-1 focus:ring-secondary"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-xs">
            <label className="text-xs font-semibold text-on-surface-variant">Mobile Number</label>
            <input 
              className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-surface-container-lowest focus:border-secondary focus:ring-1 focus:ring-secondary"
              required
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
            <div className="space-y-xs">
              <label className="text-xs font-semibold text-on-surface-variant">Guardian Name</label>
              <input 
                className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-surface-container-lowest focus:border-secondary focus:ring-1 focus:ring-secondary"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
              />
            </div>
            <div className="space-y-xs">
              <label className="text-xs font-semibold text-on-surface-variant">Guardian Phone</label>
              <input 
                className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-surface-container-lowest focus:border-secondary focus:ring-1 focus:ring-secondary"
                type="tel"
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
              />
            </div>
          </div>

          {student?.id_proof_url && (
            <div className="space-y-xs pt-xs">
              <label className="text-xs font-semibold text-on-surface-variant">My Registered ID Proof</label>
              <div className="p-sm bg-surface-container-low rounded border flex items-center justify-between">
                <div className="flex items-center gap-sm">
                  <span className="material-symbols-outlined text-secondary">badge</span>
                  <span className="text-xs text-primary font-medium">Uploaded ID document</span>
                </div>
                <button 
                  type="button"
                  onClick={() => setShowPreview(!showPreview)}
                  className="text-xs font-bold text-secondary hover:underline"
                >
                  {showPreview ? "Hide File" : "View File"}
                </button>
              </div>
              {showPreview && (
                <div className="mt-2 p-2 border border-outline-variant rounded bg-surface-container-lowest flex justify-center">
                  {student.id_proof_url.endsWith(".pdf") ? (
                    <iframe 
                      src={student.id_proof_url} 
                      className="w-full h-64 border-none rounded"
                      title="ID Proof PDF"
                    />
                  ) : (
                    <img 
                      src={student.id_proof_url} 
                      alt="ID Proof" 
                      className="max-h-64 w-auto object-contain rounded"
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Submit */}
        <button 
          type="submit" 
          disabled={saving}
          className="w-full py-3 bg-primary text-on-primary font-bold rounded-lg hover:bg-slate-800 transition-all flex items-center justify-center gap-xs disabled:opacity-50"
        >
          <span>{saving ? "Saving Changes..." : "Save Profile Details"}</span>
          <span className="material-symbols-outlined text-sm">save</span>
        </button>
      </form>
    </div>
  );
}
