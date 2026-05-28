"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function MyLibraryPage() {
  const [library, setLibrary] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    setCanNativeShare(typeof navigator !== "undefined" && "share" in navigator);
  }, []);

  useEffect(() => {
    async function fetchLibrary() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data: studentData, error: studErr } = await supabase
          .from("students")
          .select("library_id")
          .eq("user_id", user.id)
          .single();

        if (studErr || !studentData) throw studErr;

        // Fetch library details via API route (bypasses RLS on libraries table)
        const res = await fetch(`/api/library/details?library_id=${studentData.library_id}`);
        if (!res.ok) {
          const errBody = await res.json();
          throw new Error(errBody.error || "Failed to fetch library details");
        }

        const libData = await res.json();
        setLibrary(libData);
      } catch (err: any) {
        console.error("Error loading library details:", err);
        setErrorMsg(err.message || JSON.stringify(err));
      } finally {
        setLoading(false);
      }
    }

    fetchLibrary();
  }, []);

  const joinLink = library
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/register/${library.library_code}`
    : "";

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(joinLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
      const input = document.createElement("input");
      input.value = joinLink;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleShareWhatsApp = () => {
    const text = `Join *${library?.name}* library on LunaLib! Register here: ${joinLink}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  const handleShareNative = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Join ${library?.name} on LunaLib`,
          text: `Register for a seat at ${library?.name} library`,
          url: joinLink,
        });
      } catch {}
    }
  };

  const formatTime12Hour = (time24: string) => {
    if (!time24) return "";
    const [hoursStr, minutes] = time24.split(":");
    let hours = parseInt(hoursStr, 10);
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    hours = hours ? hours : 12;
    return `${hours}:${minutes} ${ampm}`;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <span className="material-symbols-outlined text-secondary text-5xl animate-spin">progress_activity</span>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-primary">My Library</h1>
        <p className="text-sm text-on-surface-variant">View library profile and invite others to join.</p>
      </div>

      {library ? (
        <div className="space-y-lg">
          {/* Library Profile Card */}
          <div className="bg-white rounded-xl border border-outline-variant/30 shadow-sm overflow-hidden">
            {/* Profile Header */}
            <div className="bg-primary px-lg py-xl flex flex-col items-center text-center relative">
              <div className="w-20 h-20 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center border-2 border-white/30 shadow-lg">
                <span className="material-symbols-outlined text-[40px] text-white" style={{ fontVariationSettings: "'FILL' 1" }}>local_library</span>
              </div>
              <h2 className="text-2xl font-bold text-white mt-md">{library.name || "Library Name Not Set"}</h2>
              <p className="text-sm text-white/70 flex items-center gap-1 mt-1">
                <span className="material-symbols-outlined text-[14px]">location_on</span>
                {library.city || "City not set"}
              </p>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-3 divide-x divide-outline-variant/30 border-b border-outline-variant/30">
              <div className="py-md text-center">
                <span className="text-xl font-bold text-primary block">{library.student_count}</span>
                <span className="text-[10px] text-on-surface-variant font-semibold uppercase tracking-wider">Students</span>
              </div>
              <div className="py-md text-center">
                <span className="text-xl font-bold text-primary block">{library.seat_count}</span>
                <span className="text-[10px] text-on-surface-variant font-semibold uppercase tracking-wider">Total Seats</span>
              </div>
              <div className="py-md text-center">
                <span className="text-xl font-bold text-primary block">{library.shifts?.length || 0}</span>
                <span className="text-[10px] text-on-surface-variant font-semibold uppercase tracking-wider">Shifts</span>
              </div>
            </div>

            {/* Details Section */}
            <div className="p-lg space-y-lg">
              {/* Address */}
              <div className="space-y-xs">
                <div className="flex items-center gap-sm">
                  <span className="material-symbols-outlined text-secondary text-lg">apartment</span>
                  <h3 className="text-xs font-bold text-on-surface uppercase tracking-wider">Address</h3>
                </div>
                <p className="text-sm text-on-surface-variant leading-relaxed pl-7">
                  {library.address || "Address not provided by the library owner yet."}
                  {library.city && library.address && `, ${library.city}`}
                </p>
              </div>

              {/* Shifts */}
              {library.shifts && library.shifts.length > 0 && (
                <div className="space-y-sm">
                  <div className="flex items-center gap-sm">
                    <span className="material-symbols-outlined text-secondary text-lg">schedule</span>
                    <h3 className="text-xs font-bold text-on-surface uppercase tracking-wider">Available Shifts</h3>
                  </div>
                  <div className="pl-7 space-y-xs">
                    {library.shifts.map((shift: any) => (
                      <div key={shift.id} className="flex items-center justify-between py-1.5 px-sm rounded-lg bg-surface-container-low">
                        <span className="text-sm font-medium text-primary">{shift.name}</span>
                        <span className="text-xs text-on-surface-variant">
                          {formatTime12Hour(shift.start_time)} – {formatTime12Hour(shift.end_time)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Joined date */}
              {library.created_at && (
                <div className="flex items-center gap-sm">
                  <span className="material-symbols-outlined text-secondary text-lg">calendar_today</span>
                  <span className="text-xs text-on-surface-variant">
                    Library since {new Date(library.created_at).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Invite / Share Section */}
          <div className="bg-white rounded-xl border border-outline-variant/30 shadow-sm overflow-hidden">
            <div className="p-md border-b border-outline-variant/30 bg-surface-container-low">
              <h2 className="text-sm font-bold text-primary flex items-center gap-sm">
                <span className="material-symbols-outlined text-secondary">group_add</span>
                Invite Friends to Join
              </h2>
              <p className="text-[11px] text-on-surface-variant mt-0.5">Share this link so others can register at your library.</p>
            </div>

            <div className="p-lg space-y-md">
              {/* Join Link Display */}
              <div className="flex items-center gap-sm">
                <div className="flex-1 px-sm py-2 bg-surface-container-lowest border border-dashed border-outline-variant rounded-lg flex items-center overflow-hidden">
                  <span className="material-symbols-outlined text-secondary text-sm mr-2 shrink-0">link</span>
                  <span className="text-xs text-primary font-mono truncate">{joinLink}</span>
                </div>
                <button
                  onClick={handleCopyLink}
                  className={`shrink-0 px-md py-2 rounded-lg font-bold text-xs transition-all flex items-center gap-1 ${
                    copied
                      ? "bg-green-50 text-green-700 border border-green-200"
                      : "bg-primary text-white hover:bg-slate-800"
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">
                    {copied ? "check" : "content_copy"}
                  </span>
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>

              {/* Share Buttons */}
              <div className="flex gap-sm">
                <button
                  onClick={handleShareWhatsApp}
                  className="flex-1 py-2.5 rounded-lg font-semibold text-xs border border-green-200 bg-green-50 text-green-700 hover:bg-green-100 transition-all flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                  </svg>
                  Share on WhatsApp
                </button>

                {canNativeShare && (
                  <button
                    onClick={handleShareNative}
                    className="flex-1 py-2.5 rounded-lg font-semibold text-xs border border-outline-variant bg-surface-container-low text-primary hover:bg-surface-container transition-all flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined text-sm">share</span>
                    More Options
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-20 bg-white rounded-xl border border-dashed border-outline-variant">
          <span className="material-symbols-outlined text-[64px] text-outline mb-4">error</span>
          <h3 className="text-xl font-bold text-primary mb-2">No Library Found</h3>
          <p className="text-on-surface-variant text-sm mb-4">We couldn&apos;t load the library details. Please contact your administrator.</p>
          {errorMsg && (
            <div className="inline-block bg-red-50 text-red-600 p-3 rounded-lg text-xs font-mono text-left max-w-lg overflow-auto">
              Error Details: {errorMsg}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
