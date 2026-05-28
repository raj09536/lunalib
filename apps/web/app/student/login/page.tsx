"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function StudentLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // 1. Perform Supabase Sign In with email and password
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInError) {
        throw new Error("Invalid email or password. Please try again.");
      }

      if (data?.user) {
        // Double check if student table profile exists
        const { data: student, error: studentError } = await supabase
          .from("students")
          .select("id, status")
          .eq("user_id", data.user.id)
          .single();

        if (studentError || !student) {
          throw new Error("No student profile linked to this account. Please contact your library owner.");
        }

        if (student.status !== "active") {
          throw new Error(`Your account is currently pending approval. Please contact the library owner.`);
        }

        // Redirect to student dashboard
        router.push("/student");
      }
    } catch (err: any) {
      setError(err.message || "Failed to log in.");
      // Sign out auth user if session was created but profile verification failed
      await supabase.auth.signOut();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-background text-on-surface font-sans min-h-screen flex items-center justify-center overflow-hidden">
      <main className="w-full h-screen flex flex-col md:flex-row bg-surface-container-lowest">
        {/* Left Side: Login Form */}
        <section className="w-full md:w-[45%] xl:w-[40%] bg-surface flex flex-col justify-center px-margin-mobile md:px-margin-desktop py-xxl">
          <div className="max-w-md mx-auto w-full space-y-xl">
            {/* Logo */}
            <div className="flex justify-start">
              <Link href="/" className="flex items-center space-x-sm cursor-pointer">
                <img src="/luna.logo.png" alt="LunaLib Logo" className="h-8 w-auto object-contain" />
                <span className="font-sans text-xl font-bold text-primary">LunaLib</span>
              </Link>
            </div>
            {/* Header */}
            <div className="space-y-sm">
              <h1 className="text-3xl font-bold text-primary tracking-tight">Student Login</h1>
              <p className="text-sm text-on-surface-variant">Welcome back! Enter your email and password to access your student portal.</p>
            </div>

            {error && (
              <div className="p-md bg-error-container text-on-error-container rounded-lg text-sm border border-error/10 flex items-center gap-sm">
                <span className="material-symbols-outlined text-base">error</span>
                <span>{error}</span>
              </div>
            )}

            {/* Form */}
            <form className="space-y-lg" onSubmit={handleLogin}>
              {/* Email */}
              <div className="space-y-xs">
                <label className="text-sm font-medium text-on-surface-variant" htmlFor="email">Email Address</label>
                <div className="relative group">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-secondary text-[22px] pointer-events-none z-10 block">
                    mail
                  </span>
                  <input 
                    className="w-full pl-12 pr-md py-4 bg-surface-container-lowest border border-outline-variant rounded-lg focus:ring-4 focus:ring-secondary/10 focus:border-secondary outline-none transition-all text-sm" 
                    id="email" 
                    placeholder="your@email.com" 
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              {/* Password */}
              <div className="space-y-xs">
                <div className="flex justify-between items-center">
                  <label className="text-sm font-medium text-on-surface-variant" htmlFor="password">Password</label>
                  <Link 
                    href="/forgot-password"
                    className="text-xs font-semibold text-secondary hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative group">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-secondary text-[22px] pointer-events-none z-10 block">
                    lock
                  </span>
                  <input 
                    className="w-full pl-12 pr-12 py-4 bg-surface-container-lowest border border-outline-variant rounded-lg focus:ring-4 focus:ring-secondary/10 focus:border-secondary outline-none transition-all text-sm" 
                    id="password" 
                    placeholder="••••••••" 
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>
              {/* Button */}
              <button 
                className="w-full bg-primary text-on-primary py-md rounded-lg font-semibold hover:bg-primary-container transition-all transform active:scale-[0.98] soft-shadow disabled:opacity-50" 
                type="submit"
                disabled={loading}
              >
                {loading ? "Signing In..." : "Sign In"}
              </button>
            </form>
            {/* Footer Link */}
            <div className="pt-xl text-center border-t border-outline-variant">
              <p className="text-sm text-on-surface-variant">
                Are you a library owner? 
                <Link className="text-primary font-bold hover:text-secondary transition-colors ml-xs" href="/login">
                  Owner Login
                </Link>
              </p>
            </div>
          </div>
        </section>
        {/* Right Side: High-Impact Panel */}
        <section className="hidden md:flex flex-1 relative overflow-hidden bg-primary-container">
          {/* Background Image with Overlay */}
          <div className="absolute inset-0 z-0 opacity-20">
            <div className="w-full h-full bg-[url('https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&q=80&w=1200')] bg-cover bg-center"></div>
          </div>
          {/* Gradient Layer */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/95 to-secondary/30 z-10"></div>
          {/* Content Container */}
          <div className="relative z-20 flex flex-col justify-center items-start px-xxl max-w-2xl text-on-primary">
            <span className="inline-block px-md py-xs bg-secondary-container/30 border border-secondary-container/50 rounded-full text-xs font-semibold mb-lg">
              Academic Portal
            </span>
            <h2 className="text-4xl font-bold leading-tight mb-md">Focus on your future.</h2>
            <p className="text-lg text-on-primary-container mb-xxl max-w-md">
              Access your seat assignment, attendance history, and digital resources in one click.
            </p>
            {/* Stats Cards */}
            <div className="grid grid-cols-2 gap-gutter w-full">
              <div className="glossy-card p-lg rounded-xl flex flex-col gap-sm">
                <span className="material-symbols-outlined text-secondary-fixed-dim text-[32px]">schedule</span>
                <h3 className="text-lg font-bold">24/7 Access</h3>
                <p className="text-xs text-on-primary-container">Enter anytime with your digital key.</p>
              </div>
              <div className="glossy-card p-lg rounded-xl flex flex-col gap-sm">
                <span className="material-symbols-outlined text-secondary-fixed-dim text-[32px]">event_seat</span>
                <h3 className="text-lg font-bold">Reserved Study Seat</h3>
                <p className="text-xs text-on-primary-container">Your designated seat is secured for your shift.</p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
