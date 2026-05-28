"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [libraryId, setLibraryId] = useState<string | null>(null);

  // Messages
  const [profileMessage, setProfileMessage] = useState<{ type: "success" | "error", text: string } | null>(null);
  const [shiftMessage, setShiftMessage] = useState<{ type: "success" | "error", text: string } | null>(null);
  
  // Confirmation Modal
  const [shiftToDelete, setShiftToDelete] = useState<string | null>(null);

  // Library Profile State
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  
  // Shifts State
  const [shifts, setShifts] = useState<any[]>([]);
  const [newShiftName, setNewShiftName] = useState("");
  const [newShiftStart, setNewShiftStart] = useState("");
  const [newShiftEnd, setNewShiftEnd] = useState("");

  const fetchSettingsData = async () => {
    setLoading(true);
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
        .select("id, name, address, city")
        .eq("owner_id", owner.id)
        .single();
      if (!library) return;

      setLibraryId(library.id);
      setName(library.name || "");
      setAddress(library.address || "");
      setCity(library.city || "");

      const { data: shiftsList } = await supabase
        .from("shifts")
        .select("*")
        .eq("library_id", library.id)
        .order("start_time", { ascending: true });

      setShifts(shiftsList || []);
    } catch (e) {
      console.error("Error fetching settings:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettingsData();
  }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!libraryId) return;
    setUpdating(true);
    setProfileMessage(null);
    try {
      const { error } = await supabase
        .from("libraries")
        .update({ name, address, city })
        .eq("id", libraryId);
      if (error) throw error;
      setProfileMessage({ type: "success", text: "Library profile updated successfully!" });
      setTimeout(() => setProfileMessage(null), 3000);
    } catch (e: any) {
      setProfileMessage({ type: "error", text: "Failed to update library profile: " + e.message });
    } finally {
      setUpdating(false);
    }
  };

  const handleAddShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!libraryId || !newShiftName || !newShiftStart || !newShiftEnd) return;
    setUpdating(true);
    setShiftMessage(null);
    try {
      const { error } = await supabase
        .from("shifts")
        .insert({
          library_id: libraryId,
          name: newShiftName,
          start_time: `${newShiftStart}:00`,
          end_time: `${newShiftEnd}:00`,
        });
      if (error) throw error;
      setNewShiftName("");
      setNewShiftStart("");
      setNewShiftEnd("");
      setShiftMessage({ type: "success", text: "Shift added successfully!" });
      setTimeout(() => setShiftMessage(null), 3000);
      await fetchSettingsData();
    } catch (e: any) {
      setShiftMessage({ type: "error", text: "Failed to add shift: " + e.message });
    } finally {
      setUpdating(false);
    }
  };

  const confirmDeleteShift = async () => {
    if (!shiftToDelete) return;
    setUpdating(true);
    setShiftMessage(null);
    try {
      const { error } = await supabase
        .from("shifts")
        .delete()
        .eq("id", shiftToDelete);
      if (error) throw error;
      setShiftMessage({ type: "success", text: "Shift deleted successfully!" });
      setTimeout(() => setShiftMessage(null), 3000);
      await fetchSettingsData();
    } catch (e: any) {
      setShiftMessage({ type: "error", text: "Failed to delete shift: " + e.message });
    } finally {
      setUpdating(false);
      setShiftToDelete(null);
    }
  };

  const formatTime12Hour = (time24: string) => {
    if (!time24) return "";
    const [hoursStr, minutes] = time24.split(":");
    let hours = parseInt(hoursStr, 10);
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    hours = hours ? hours : 12; // the hour '0' should be '12'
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
    <div className="space-y-xl max-w-4xl relative">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-primary">Settings</h1>
        <p className="text-sm text-on-surface-variant">Manage your library profile, shifts, and core configurations.</p>
      </div>

      <div className="grid grid-cols-1 gap-xl">
        {/* Library Profile Section */}
        <div className="bg-white rounded-xl border border-outline-variant/30 shadow-sm overflow-hidden">
          <div className="p-md border-b border-outline-variant/30 bg-surface-container-low flex justify-between items-center">
            <h2 className="text-lg font-bold text-primary flex items-center gap-sm">
              <span className="material-symbols-outlined">storefront</span> Library Profile
            </h2>
          </div>
          <form onSubmit={handleUpdateProfile} className="p-lg space-y-md">
            
            {profileMessage && (
              <div className={`p-sm rounded-lg text-sm flex items-center gap-sm ${profileMessage.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                <span className="material-symbols-outlined text-base">
                  {profileMessage.type === 'success' ? 'check_circle' : 'error'}
                </span>
                {profileMessage.text}
              </div>
            )}

            <div className="space-y-xs">
              <label className="text-xs font-semibold text-on-surface-variant block">Library Unique ID</label>
              <div className="w-full px-sm py-2 border border-dashed border-outline-variant bg-surface-container-lowest text-on-surface-variant text-sm rounded flex items-center justify-between">
                <span className="font-mono text-xs text-primary font-bold tracking-widest">
                  {libraryId?.split('-').join('').substring(0, 12).toUpperCase()}
                </span>
                <button 
                  type="button"
                  onClick={() => {
                    const shortId = libraryId?.split('-').join('').substring(0, 12).toUpperCase() || "";
                    navigator.clipboard.writeText(shortId);
                    setProfileMessage({ type: 'success', text: 'Library Code copied to clipboard!' });
                    setTimeout(() => setProfileMessage(null), 3000);
                  }} 
                  className="material-symbols-outlined text-sm hover:text-secondary transition-colors cursor-pointer"
                  title="Copy ID"
                >
                  content_copy
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
              <div className="space-y-xs">
                <label className="text-xs font-semibold text-on-surface-variant block">Library Name</label>
                <input 
                  type="text" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  required
                  className="w-full px-sm py-2 border rounded text-sm bg-white focus:outline-none focus:border-secondary"
                />
              </div>
              <div className="space-y-xs">
                <label className="text-xs font-semibold text-on-surface-variant block">City</label>
                <input 
                  type="text" 
                  value={city} 
                  onChange={(e) => setCity(e.target.value)} 
                  required
                  className="w-full px-sm py-2 border rounded text-sm bg-white focus:outline-none focus:border-secondary"
                />
              </div>
            </div>
            <div className="space-y-xs">
              <label className="text-xs font-semibold text-on-surface-variant block">Street Address</label>
              <textarea 
                value={address} 
                onChange={(e) => setAddress(e.target.value)} 
                required
                rows={2}
                className="w-full px-sm py-2 border rounded text-sm bg-white focus:outline-none focus:border-secondary"
              ></textarea>
            </div>
            <div className="flex justify-end pt-sm">
              <button 
                type="submit" 
                disabled={updating}
                className="bg-primary text-white px-xl py-2 rounded font-bold text-sm hover:bg-slate-800 disabled:opacity-50 transition-colors"
              >
                {updating ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </form>
        </div>

        {/* Shifts Management Section */}
        <div className="bg-white rounded-xl border border-outline-variant/30 shadow-sm overflow-hidden">
          <div className="p-md border-b border-outline-variant/30 bg-surface-container-low">
            <h2 className="text-lg font-bold text-primary flex items-center gap-sm">
              <span className="material-symbols-outlined">schedule</span> Shifts Management
            </h2>
          </div>
          <div className="p-lg space-y-lg">
            
            {shiftMessage && (
              <div className={`p-sm rounded-lg text-sm flex items-center gap-sm ${shiftMessage.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                <span className="material-symbols-outlined text-base">
                  {shiftMessage.type === 'success' ? 'check_circle' : 'error'}
                </span>
                {shiftMessage.text}
              </div>
            )}

            {/* Existing Shifts List */}
            <div className="space-y-md">
              <h3 className="text-sm font-bold text-on-surface">Existing Shifts</h3>
              {shifts.length === 0 ? (
                <p className="text-sm text-on-surface-variant">No shifts found.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
                  {shifts.map(shift => (
                    <div key={shift.id} className="border border-outline-variant/30 rounded-lg p-md flex justify-between items-center bg-surface-container-lowest">
                      <div>
                        <p className="font-bold text-primary">{shift.name}</p>
                        <p className="text-xs text-on-surface-variant">
                          {formatTime12Hour(shift.start_time)} - {formatTime12Hour(shift.end_time)}
                        </p>
                      </div>
                      <button 
                        onClick={() => setShiftToDelete(shift.id)}
                        disabled={updating}
                        className="text-error hover:bg-error-container/20 p-sm rounded-full transition-colors flex items-center"
                        title="Delete Shift"
                      >
                        <span className="material-symbols-outlined text-sm">delete</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add New Shift */}
            <div className="pt-md border-t border-outline-variant/30">
              <h3 className="text-sm font-bold text-on-surface mb-md">Add New Shift</h3>
              <form onSubmit={handleAddShift} className="grid grid-cols-1 md:grid-cols-4 gap-md items-end">
                <div className="space-y-xs md:col-span-2">
                  <label className="text-xs font-semibold text-on-surface-variant block">Shift Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Morning Shift"
                    value={newShiftName} 
                    onChange={(e) => setNewShiftName(e.target.value)} 
                    required
                    className="w-full px-sm py-2 border rounded text-sm bg-white focus:outline-none focus:border-secondary"
                  />
                </div>
                <div className="space-y-xs">
                  <label className="text-xs font-semibold text-on-surface-variant block">Start Time</label>
                  <input 
                    type="time" 
                    value={newShiftStart} 
                    onChange={(e) => setNewShiftStart(e.target.value)} 
                    required
                    className="w-full px-sm py-2 border rounded text-sm bg-white focus:outline-none focus:border-secondary"
                  />
                </div>
                <div className="space-y-xs">
                  <label className="text-xs font-semibold text-on-surface-variant block">End Time</label>
                  <input 
                    type="time" 
                    value={newShiftEnd} 
                    onChange={(e) => setNewShiftEnd(e.target.value)} 
                    required
                    className="w-full px-sm py-2 border rounded text-sm bg-white focus:outline-none focus:border-secondary"
                  />
                </div>
                <div className="md:col-span-4 flex justify-end pt-xs">
                  <button 
                    type="submit" 
                    disabled={updating}
                    className="bg-secondary text-white px-xl py-2 rounded font-bold text-sm hover:opacity-90 disabled:opacity-50 transition-colors"
                  >
                    {updating ? "Adding..." : "Add Shift"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {shiftToDelete && (
        <div className="fixed inset-0 bg-primary/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-lg space-y-md animate-reveal">
            <h3 className="text-lg font-bold text-primary">Delete Shift?</h3>
            <p className="text-sm text-on-surface-variant">
              Are you sure you want to delete this shift? This action might affect students currently assigned to it.
            </p>
            <div className="flex justify-end gap-sm pt-sm">
              <button 
                onClick={() => setShiftToDelete(null)}
                className="px-md py-2 border border-outline-variant text-primary font-semibold text-sm rounded hover:bg-surface-container-low transition-colors"
                disabled={updating}
              >
                Cancel
              </button>
              <button 
                onClick={confirmDeleteShift}
                className="px-md py-2 bg-error text-white font-semibold text-sm rounded hover:bg-error/90 transition-colors"
                disabled={updating}
              >
                {updating ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
