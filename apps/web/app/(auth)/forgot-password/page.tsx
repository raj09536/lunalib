"use client";

import React, { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const emailTrimmed = email.trim().toLowerCase();

      const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
      
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(emailTrimmed, {
        redirectTo: `${origin}/reset-password`,
      });

      if (resetError) {
        throw resetError;
      }

      setSuccess("A password reset link has been successfully sent to your email address.");
      setEmail("");
    } catch (err: any) {
      setError(err.message || "Failed to send reset link. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#030712] text-white flex items-center justify-center p-4 overflow-hidden font-sans">
      {/* Decorative Aurora Blobs */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-secondary/15 rounded-full blur-[120px] pointer-events-none animate-pulse duration-[6000ms]" />
      <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-secondary-container/10 rounded-full blur-[120px] pointer-events-none animate-pulse duration-[8000ms]" />
      <div className="absolute top-1/3 right-1/3 w-[300px] h-[300px] bg-[#1e293b]/30 rounded-full blur-[100px] pointer-events-none" />

      {/* Main Glass Card */}
      <div className="relative z-10 w-full max-w-md bg-white/[0.02] backdrop-blur-2xl border border-white/10 rounded-3xl p-8 md:p-10 shadow-2xl flex flex-col space-y-8">
        
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-4">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="p-2 bg-white/5 rounded-xl border border-white/10 shadow-inner group-hover:scale-105 transition-transform">
              <img src="/luna.logo.png" alt="LunaLib Logo" className="h-7 w-auto object-contain animate-pulse" />
            </div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-white to-white/70 bg-clip-text text-transparent">LunaLib</span>
          </Link>
          <div className="space-y-2">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">Reset Password</h1>
            <p className="text-sm text-slate-400 max-w-xs mx-auto">
              Enter your email address to receive a secure recovery link.
            </p>
          </div>
        </div>

        {/* Banners */}
        {error && (
          <div className="p-4 bg-red-950/40 border border-red-500/20 text-red-200 rounded-xl text-sm flex items-start gap-3">
            <span className="material-symbols-outlined text-red-400 mt-[2px]">error</span>
            <span className="leading-relaxed">{error}</span>
          </div>
        )}

        {success && (
          <div className="p-4 bg-emerald-950/40 border border-emerald-500/20 text-emerald-200 rounded-xl text-sm flex items-start gap-3">
            <span className="material-symbols-outlined text-emerald-400 mt-[2px]">check_circle</span>
            <span className="leading-relaxed">{success}</span>
          </div>
        )}

        {/* Input Form */}
        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider" htmlFor="email">Email Address</label>
            <div className="relative group">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-secondary transition-colors">mail</span>
              <input 
                className="w-full pl-10 pr-4 py-3 bg-white/[0.03] border border-white/10 rounded-xl outline-none text-sm placeholder:text-slate-600 text-white focus:border-secondary focus:ring-2 focus:ring-secondary/20 transition-all" 
                id="email" 
                name="email" 
                type="email"
                placeholder="name@example.com" 
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <button 
            className="w-full py-3 bg-gradient-to-r from-secondary to-[#585af2] text-white font-bold rounded-xl shadow-lg shadow-secondary/20 hover:shadow-secondary/35 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            type="submit"
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="material-symbols-outlined animate-spin text-sm">progress_activity</span>
                <span>Sending secure link...</span>
              </>
            ) : (
              <span>Send Recovery Link</span>
            )}
          </button>
        </form>

        {/* Footer actions */}
        <div className="pt-4 border-t border-white/5 text-center flex flex-col space-y-2">
          <p className="text-sm text-slate-400 font-medium">
            Remember password? <Link className="text-secondary hover:text-[#585af2] font-semibold transition-colors" href="/login">Sign In</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
