"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      // 1. Sign up user in Supabase Auth
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name,
            phone,
            role: "owner"
          }
        }
      });

      if (signUpError) throw signUpError;
      if (!data?.user) throw new Error("Signup failed. Please try again.");

      // 2. Create profile in library_owners
      const { error: profileError } = await supabase
        .from("library_owners")
        .insert({
          user_id: data.user.id,
          name,
          phone,
          email,
        });

      if (profileError) throw profileError;

      setSuccess("Account created successfully! Redirecting to onboarding...");
      setTimeout(() => {
        router.push("/dashboard/onboarding");
      }, 1500);
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-surface font-sans text-on-surface min-h-screen">
      <main className="flex min-h-screen">
        {/* Left Side: Visuals */}
        <section className="hidden lg:flex w-1/2 relative bg-primary overflow-hidden items-center justify-center">
          <div className="absolute inset-0 z-0">
            <img 
              className="object-cover w-full h-full opacity-60" 
              alt="Premium Library Interior" 
              src="https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&q=80&w=1200"
            />
            <div className="absolute inset-0 bg-gradient-to-tr from-primary via-primary/40 to-transparent"></div>
          </div>
          <div className="relative z-10 p-xxl max-w-xl text-on-primary">
            <div className="mb-lg">
              <span className="inline-block px-md py-xs bg-secondary text-on-secondary text-xs font-semibold rounded-full mb-md uppercase tracking-widest">
                Premium Access
              </span>
              <h1 className="text-4xl font-bold text-white mb-md leading-tight">Join the Future of Study Libraries.</h1>
              <p className="text-lg text-surface-variant/80">Experience a sophisticated platform designed for high-density academic workflows and institutional excellence.</p>
            </div>
            <div className="flex gap-lg items-center mt-xxl border-t border-white/10 pt-lg">
              <div className="flex flex-col">
                <span className="text-white text-xl font-bold">2.4k+</span>
                <span className="text-surface-variant/60 text-xs font-semibold">Active Institutions</span>
              </div>
              <div className="w-px h-10 bg-white/10"></div>
              <div className="flex flex-col">
                <span className="text-white text-xl font-bold">99.9%</span>
                <span className="text-surface-variant/60 text-xs font-semibold">Uptime Reliability</span>
              </div>
            </div>
          </div>
          {/* Absolute Bottom Left Branding */}
          <Link href="/" className="absolute bottom-12 left-12 flex items-center gap-sm">
            <img src="/luna.logo.png" alt="LunaLib Logo" className="h-8 w-auto object-contain brightness-0 invert" />
            <span className="text-2xl font-bold text-white">LunaLib</span>
          </Link>
        </section>

        {/* Right Side: Signup Form */}
        <section className="w-full lg:w-1/2 flex items-center justify-center p-lg bg-surface-container-lowest">
          <div className="w-full max-w-md">
            <div className="mb-xl">
              <Link href="/" className="lg:hidden flex items-center gap-sm mb-lg">
                <img src="/luna.logo.png" alt="LunaLib Logo" className="h-8 w-auto object-contain" />
                <span className="text-2xl font-bold text-primary">LunaLib</span>
              </Link>
              <h2 className="text-2xl font-bold text-primary mb-xs">Create your account</h2>
              <p className="text-on-surface-variant text-sm">Start your journey with our professional management suite.</p>
            </div>

            {error && (
              <div className="p-md bg-error-container text-on-error-container rounded-lg text-sm mb-md border border-error/10 flex items-center gap-sm">
                <span className="material-symbols-outlined text-base">error</span>
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="p-md bg-green-50 text-green-800 rounded-lg text-sm mb-md border border-green-200 flex items-center gap-sm">
                <span className="material-symbols-outlined text-base">check_circle</span>
                <span>{success}</span>
              </div>
            )}

            <form className="space-y-md" onSubmit={handleSignup}>
              {/* Full Name */}
              <div className="space-y-xs">
                <label className="text-xs font-semibold text-on-surface-variant">Full Name</label>
                <div className="relative group border border-outline-variant rounded-lg bg-white transition-all focus-within:border-secondary focus-within:ring-2 focus-within:ring-secondary/15">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline">person</span>
                  <input 
                    className="w-full bg-transparent border-none py-3 pl-12 pr-4 outline-none text-sm placeholder:text-outline" 
                    placeholder="Enter your full name" 
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </div>

              {/* Email Address */}
              <div className="space-y-xs">
                <label className="text-xs font-semibold text-on-surface-variant">Email Address</label>
                <div className="relative group border border-outline-variant rounded-lg bg-white transition-all focus-within:border-secondary focus-within:ring-2 focus-within:ring-secondary/15">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline">mail</span>
                  <input 
                    className="w-full bg-transparent border-none py-3 pl-12 pr-4 outline-none text-sm placeholder:text-outline" 
                    placeholder="name@institution.edu" 
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              {/* Phone Number */}
              <div className="space-y-xs">
                <label className="text-xs font-semibold text-on-surface-variant">Phone Number</label>
                <div className="relative group border border-outline-variant rounded-lg bg-white transition-all focus-within:border-secondary focus-within:ring-2 focus-within:ring-secondary/15">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline">call</span>
                  <input 
                    className="w-full bg-transparent border-none py-3 pl-12 pr-4 outline-none text-sm placeholder:text-outline" 
                    placeholder="Enter phone number" 
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-xs">
                <label className="text-xs font-semibold text-on-surface-variant">Password</label>
                <div className="relative group border border-outline-variant rounded-lg bg-white transition-all focus-within:border-secondary focus-within:ring-2 focus-within:ring-secondary/15">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline">lock</span>
                  <input 
                    className="w-full bg-transparent border-none py-3 pl-12 pr-12 outline-none text-sm placeholder:text-outline" 
                    id="password-input" 
                    placeholder="••••••••" 
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              <button 
                className="w-full py-3 px-lg bg-primary text-white rounded-lg font-semibold hover:bg-slate-800 transition-all shadow-md active:scale-[0.98] mt-lg disabled:opacity-50"
                type="submit"
                disabled={loading}
              >
                {loading ? "Registering..." : "Create Account"}
              </button>
            </form>

            <footer className="mt-xl pt-lg border-t border-outline-variant text-center">
              <p className="text-sm text-on-surface-variant">
                Already have an account? 
                <Link className="text-secondary font-semibold hover:underline ml-xs" href="/login">
                  Log in
                </Link>
              </p>
            </footer>
          </div>
        </section>
      </main>
    </div>
  );
}
