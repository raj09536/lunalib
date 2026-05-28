"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        throw signInError;
      }

      if (data?.user) {
        // Successful login, check if owner profile exists or navigate to onboarding
        const { data: owner, error: ownerError } = await supabase
          .from("library_owners")
          .select("id")
          .eq("user_id", data.user.id)
          .single();

        if (ownerError || !owner) {
          // If no owner profile is found, redirect to onboarding profile creation
          router.push("/dashboard/onboarding");
        } else {
          // Check if library onboarded
          const { data: library } = await supabase
            .from("libraries")
            .select("id")
            .eq("owner_id", owner.id)
            .single();

          if (library) {
            router.push("/dashboard");
          } else {
            router.push("/dashboard/onboarding");
          }
        }
      }
    } catch (err: any) {
      setError(err.message || "Invalid login credentials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-background text-on-surface min-h-screen flex items-center justify-center">
      <main className="w-full min-h-screen flex flex-col md:flex-row bg-surface-container-lowest">
        {/* Left Side: Authentication Form */}
        <section className="w-full md:w-1/2 flex flex-col justify-center items-center px-margin-mobile md:px-xxl py-xl md:py-0 relative bg-surface-container-lowest min-h-screen md:min-h-0">
          <div className="w-full max-w-md space-y-xl">
            {/* Brand Anchor */}
            <Link href="/" className="flex items-center space-x-sm cursor-pointer">
              <img src="/luna.logo.png" alt="LunaLib Logo" className="h-8 w-auto object-contain" />
              <span className="font-sans text-xl font-bold text-primary">LunaLib</span>
            </Link>
            <div className="space-y-xs">
              <h1 className="text-3xl font-bold text-primary tracking-tight">Welcome back</h1>
              <p className="text-sm text-on-surface-variant">Access your library management dashboard</p>
            </div>

            {error && (
              <div className="p-md bg-error-container text-on-error-container rounded-lg text-sm border border-error/10 flex items-center gap-sm">
                <span className="material-symbols-outlined text-base">error</span>
                <span>{error}</span>
              </div>
            )}

            {/* Form */}
            <form className="space-y-lg" onSubmit={handleLogin}>
              <div className="space-y-md">
                <div className="space-y-xs">
                  <label className="text-sm font-medium text-on-surface" htmlFor="email">Email Address</label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">mail</span>
                    <input 
                      className="w-full pl-10 pr-md py-3 bg-surface-container-lowest border border-outline-variant rounded-lg focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all outline-none text-sm" 
                      id="email" 
                      name="email" 
                      type="email"
                      placeholder="admin@university.edu" 
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-xs">
                  <div className="flex justify-between items-center">
                    <label className="text-sm font-medium text-on-surface" htmlFor="password">Password</label>
                    <Link className="text-xs font-semibold text-secondary hover:underline transition-all" href="/forgot-password">Forgot password?</Link>
                  </div>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline">lock</span>
                    <input 
                      className="w-full pl-10 pr-md py-3 bg-surface-container-lowest border border-outline-variant rounded-lg focus:ring-2 focus:ring-secondary/20 focus:border-secondary transition-all outline-none text-sm" 
                      id="password" 
                      name="password" 
                      type="password"
                      placeholder="••••••••" 
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-sm">
                <input 
                  className="w-4 h-4 text-secondary border-outline-variant rounded focus:ring-secondary" 
                  id="remember" 
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <label className="text-xs text-on-surface-variant cursor-pointer select-none" htmlFor="remember">Remember this device</label>
              </div>
              <button 
                className="w-full py-3 bg-primary text-on-primary font-semibold rounded-lg hover:bg-slate-800 transition-all active:scale-[0.98] shadow-sm disabled:opacity-50"
                type="submit"
                disabled={loading}
              >
                {loading ? "Signing In..." : "Sign In"}
              </button>
            </form>
            <div className="pt-md border-t border-outline-variant text-center">
              <p className="text-sm text-on-surface-variant mb-2">
                Are you a student? <Link className="text-secondary font-semibold hover:underline" href="/student/login">Student Login</Link>
              </p>
              <p className="text-sm text-on-surface-variant">
                Don't have an account? <Link className="text-secondary font-semibold hover:underline" href="/signup">Sign up</Link>
              </p>
            </div>
          </div>
          {/* Footer Small (Minimalist) */}
          <footer className="md:absolute md:bottom-md text-center py-md md:py-0">
            <p className="text-xs text-outline">© 2026 LunaLib Systems. All rights reserved.</p>
          </footer>
        </section>

        {/* Right Side: Brand Showcase */}
        <section className="hidden md:flex w-1/2 bg-gradient-to-br from-secondary via-secondary-container to-primary relative overflow-hidden items-center justify-center p-xxl">
          {/* Decorative Lunar Patterns */}
          <div className="absolute inset-0 lunar-pattern opacity-40"></div>
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/10 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-primary/20 rounded-full blur-3xl"></div>
          <div className="relative z-10 w-full max-w-lg space-y-xl text-on-primary">
            {/* Testimonial/Value Prop Bento-ish Layout */}
            <div className="space-y-md">
              <div className="inline-flex items-center px-md py-1 bg-white/10 backdrop-blur-md border border-white/20 rounded-full">
                <span className="material-symbols-outlined text-sm mr-xs" style={{ fontVariationSettings: "'FILL' 1" }}>stars</span>
                <span className="text-xs font-semibold">Enterprise Ready</span>
              </div>
              <h2 className="text-4xl font-bold leading-tight">Managing 500+ study spaces with ease.</h2>
              <p className="text-lg text-white/80 max-w-md">
                Join the world's leading academic institutions in modernizing library operations with our sophisticated, multi-tenant workspace platform.
              </p>
            </div>
            {/* Stats/Social Proof */}
            <div className="grid grid-cols-2 gap-md">
              <div className="p-lg bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl space-y-xs">
                <p className="text-2xl font-bold">99.9%</p>
                <p className="text-xs text-white/60">System Uptime</p>
              </div>
              <div className="p-lg bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl space-y-xs">
                <p className="text-2xl font-bold">24/7</p>
                <p className="text-xs text-white/60">Premium Support</p>
              </div>
            </div>
            {/* Aesthetic card */}
            <div className="mt-xxl rounded-xl overflow-hidden border border-white/10 shadow-2xl">
              <img 
                className="w-full h-48 object-cover opacity-80" 
                alt="Workspace" 
                src="https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&q=80&w=600"
              />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
