"use client";

import React, { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function StudentSettings() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Preferences states
  const [studyReminders, setStudyReminders] = useState(true);
  const [feeAlerts, setFeeAlerts] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [language, setLanguage] = useState("english");

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);

    try {
      const { error: updateErr } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateErr) throw updateErr;

      setSuccess(true);
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setError(err.message || "Failed to update password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-lg max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-primary">Settings</h1>
        <p className="text-sm text-on-surface-variant">Manage your account credentials, preferences, and app settings.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-lg">
        {/* Left Column (Navigation/Sidebar for settings if needed, but we'll stack them for simplicity) */}
        <div className="md:col-span-2 space-y-lg">
          
          {/* Security & Password */}
          <div className="bg-white p-lg md:p-xl rounded-xl border border-outline-variant/30 shadow-sm space-y-md">
            <div className="flex items-center gap-2 border-b border-outline-variant/30 pb-sm mb-md">
              <span className="material-symbols-outlined text-secondary">security</span>
              <h2 className="text-lg font-bold text-primary">Security & Password</h2>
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
                <span>Password updated successfully!</span>
              </div>
            )}

            <form onSubmit={handleUpdatePassword} className="space-y-md">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
                <div className="space-y-xs">
                  <label className="text-xs font-semibold text-on-surface-variant">New Password</label>
                  <input 
                    type="password"
                    className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-surface-container-lowest focus:border-secondary focus:ring-1 focus:ring-secondary"
                    placeholder="Enter new password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>
                <div className="space-y-xs">
                  <label className="text-xs font-semibold text-on-surface-variant">Confirm Password</label>
                  <input 
                    type="password"
                    className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-surface-container-lowest focus:border-secondary focus:ring-1 focus:ring-secondary"
                    placeholder="Confirm new password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </div>

              <button 
                type="submit" 
                disabled={loading}
                className="py-2 px-6 bg-primary text-white font-bold rounded-lg hover:bg-slate-800 transition-all flex items-center justify-center gap-xs disabled:opacity-50"
              >
                <span>{loading ? "Updating..." : "Update Password"}</span>
                <span className="material-symbols-outlined text-sm">vpn_key</span>
              </button>
            </form>
          </div>

          {/* App Preferences */}
          <div className="bg-white p-lg md:p-xl rounded-xl border border-outline-variant/30 shadow-sm space-y-md">
            <div className="flex items-center gap-2 border-b border-outline-variant/30 pb-sm mb-md">
              <span className="material-symbols-outlined text-secondary">tune</span>
              <h2 className="text-lg font-bold text-primary">App Preferences</h2>
            </div>
            
            <div className="space-y-lg text-sm">
              <div className="flex justify-between items-center">
                <div>
                  <span className="font-semibold text-primary block">Dark Mode</span>
                  <span className="text-xs text-on-surface-variant">Switch to a darker theme for better night viewing</span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" checked={darkMode} onChange={(e) => setDarkMode(e.target.checked)} />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-secondary/20 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-secondary"></div>
                </label>
              </div>

              <div className="flex justify-between items-center border-t border-outline-variant/20 pt-4">
                <div>
                  <span className="font-semibold text-primary block">Language</span>
                  <span className="text-xs text-on-surface-variant">Select your preferred app language</span>
                </div>
                <select 
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="px-3 py-1 border border-outline-variant rounded bg-surface-container-lowest text-primary text-sm focus:outline-none focus:border-secondary"
                >
                  <option value="english">English</option>
                  <option value="hindi">Hindi</option>
                  <option value="hinglish">Hinglish</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-lg">
          {/* Notifications */}
          <div className="bg-white p-lg rounded-xl border border-outline-variant/30 shadow-sm space-y-md">
            <div className="flex items-center gap-2 border-b border-outline-variant/30 pb-sm mb-md">
              <span className="material-symbols-outlined text-secondary">notifications_active</span>
              <h2 className="text-lg font-bold text-primary">Notifications</h2>
            </div>
            
            <div className="space-y-4 text-sm">
              <div className="flex justify-between items-start gap-4">
                <div>
                  <span className="font-semibold text-primary block">Study Reminders</span>
                  <span className="text-xs text-on-surface-variant leading-tight block mt-1">Get reminded about your daily study logs and shift timings.</span>
                </div>
                <input 
                  type="checkbox" 
                  className="w-5 h-5 mt-1 text-secondary border-outline-variant rounded focus:ring-secondary cursor-pointer"
                  checked={studyReminders}
                  onChange={(e) => setStudyReminders(e.target.checked)}
                />
              </div>
              
              <div className="flex justify-between items-start gap-4 border-t border-outline-variant/20 pt-4">
                <div>
                  <span className="font-semibold text-primary block">Fee Alerts</span>
                  <span className="text-xs text-on-surface-variant leading-tight block mt-1">Receive notifications before your upcoming fee payment due dates.</span>
                </div>
                <input 
                  type="checkbox" 
                  className="w-5 h-5 mt-1 text-secondary border-outline-variant rounded focus:ring-secondary cursor-pointer"
                  checked={feeAlerts}
                  onChange={(e) => setFeeAlerts(e.target.checked)}
                />
              </div>
            </div>
          </div>

          {/* Danger Zone */}
          <div className="bg-white p-lg rounded-xl border border-red-200 shadow-sm space-y-md">
            <div className="flex items-center gap-2 border-b border-red-100 pb-sm mb-md">
              <span className="material-symbols-outlined text-red-500">warning</span>
              <h2 className="text-lg font-bold text-red-600">Danger Zone</h2>
            </div>
            <p className="text-xs text-on-surface-variant mb-4">Actions here are permanent and cannot be undone. Please proceed with caution.</p>
            <button className="w-full py-2 px-4 border border-red-500 text-red-600 font-semibold rounded-lg hover:bg-red-50 transition-colors text-sm text-left flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">logout</span>
              Log out of all devices
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
