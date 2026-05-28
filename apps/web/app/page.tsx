"use client";

import React, { useEffect } from "react";
import Link from "next/link";

export default function LandingPage() {
  useEffect(() => {
    // Navigation scroll effect
    const handleScroll = () => {
      const nav = document.querySelector("nav");
      if (!nav) return;
      if (window.scrollY > 50) {
        nav.classList.add("h-16", "shadow-md");
        nav.classList.remove("h-20", "shadow-sm");
      } else {
        nav.classList.add("h-20", "shadow-sm");
        nav.classList.remove("h-16", "shadow-md");
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="bg-surface font-sans text-on-surface min-h-screen">
      {/* Top Navigation Bar */}
      <nav className="bg-surface/85 backdrop-blur-md border-b border-outline-variant/30 fixed top-0 left-0 w-full z-50 flex justify-between items-center px-margin-mobile md:px-margin-desktop h-20 max-w-7xl mx-auto right-0 transition-all duration-300 ease-in-out shadow-sm">
        <div className="flex items-center gap-sm">
          <img src="/luna.logo.png" alt="LunaLib Logo" className="h-8 w-auto object-contain" />
          <span className="font-sans text-2xl font-bold text-secondary">LunaLib</span>
        </div>
        <div className="hidden md:flex gap-xl">
          <a className="font-medium text-secondary border-b-2 border-secondary pb-1" href="#features">Features</a>
          <a className="font-medium text-on-surface-variant hover:text-secondary transition-colors" href="#how-it-works">How it Works</a>
          <a className="font-medium text-on-surface-variant hover:text-secondary transition-colors" href="#pricing">Pricing</a>
          <a className="font-medium text-on-surface-variant hover:text-secondary transition-colors" href="#testimonials">Testimonials</a>
        </div>
        <div className="flex items-center gap-md">
          <Link href="/login" className="font-medium text-on-surface-variant hover:text-secondary px-md py-sm transition-colors">
            Login
          </Link>
          <Link href="/signup" className="bg-primary text-on-primary font-semibold px-lg py-sm rounded-lg hover:bg-primary-container transition-all">
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="pt-xxl mt-20 pb-xxl px-margin-mobile md:px-margin-desktop max-w-7xl mx-auto flex flex-col md:flex-row items-center gap-xxl overflow-hidden">
        <div className="flex-1 space-y-lg">
          <div className="inline-flex items-center gap-sm bg-secondary/10 px-md py-xs rounded-full border border-secondary/20">
            <span className="material-symbols-outlined text-secondary text-sm">auto_awesome</span>
            <span className="text-secondary font-semibold text-xs uppercase tracking-wider">New: Interactive Seat Grid</span>
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-primary tracking-tight leading-tight">
            Manage Your Study Library with <span className="text-secondary">Effortless Precision.</span>
          </h1>
          <p className="text-lg text-on-surface-variant max-w-xl">
            The all-in-one platform for student management, attendance tracking, and fee automation. Built for modern library owners who value efficiency and growth.
          </p>
          <div className="flex flex-wrap gap-md pt-sm">
            <Link href="/signup" className="bg-primary text-on-primary px-xxl py-md rounded-lg font-medium hover:scale-[1.02] transition-transform flex items-center gap-sm">
              Start Free Trial
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </Link>
            <a href="#demo" className="bg-surface-container-lowest border border-outline-variant text-primary px-xxl py-md rounded-lg font-medium hover:bg-surface-container-high transition-all flex items-center gap-sm">
              <span className="material-symbols-outlined text-sm">play_circle</span>
              Watch Demo
            </a>
          </div>
        </div>
        <div className="flex-1 relative">
          <div className="bg-secondary/5 absolute -inset-10 rounded-full blur-3xl -z-10"></div>
          <div className="rounded-xl border border-outline-variant bg-white p-2 shadow-xl overflow-hidden">
            <img 
              className="rounded-lg w-full h-auto object-cover" 
              alt="Premium Study Library environment" 
              src="https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&q=80&w=1200"
            />
          </div>
        </div>
      </header>

      {/* Features Section (Bento Grid) */}
      <section id="features" className="py-xxl bg-surface-container-lowest">
        <div className="max-w-7xl mx-auto px-margin-mobile md:px-margin-desktop">
          <div className="text-center mb-xxl">
            <h2 className="text-3xl md:text-4xl font-bold text-primary mb-md">Engineered for Operational Excellence</h2>
            <p className="text-on-surface-variant max-w-2xl mx-auto">Skip the spreadsheets. Our intelligent tools automate the tedious parts of running a study space.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-lg">
            {/* Feature 1 */}
            <div className="md:col-span-8 bg-surface-container-low p-xxl rounded-xl bento-card border border-outline-variant/50 relative overflow-hidden group">
              <div className="relative z-10">
                <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center mb-lg shadow-sm border border-outline-variant/30">
                  <span className="material-symbols-outlined text-secondary text-2xl">qr_code_scanner</span>
                </div>
                <h3 className="text-2xl font-bold mb-sm text-primary">Smart Attendance</h3>
                <p className="text-on-surface-variant max-w-md">Real-time check-ins and logs using unique student IDs or QR scans. Monitor occupancy rates with instant live dashboards and GPS-based radius verification.</p>
              </div>
              <div className="absolute right-4 bottom-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <span className="material-symbols-outlined text-[120px]">check_circle</span>
              </div>
            </div>
            {/* Feature 2 */}
            <div className="md:col-span-4 bg-secondary p-xxl rounded-xl bento-card border border-secondary/20 text-on-secondary">
              <div className="w-12 h-12 bg-white/10 rounded-lg flex items-center justify-center mb-lg backdrop-blur-sm">
                <span className="material-symbols-outlined text-white text-2xl">payments</span>
              </div>
              <h3 className="text-2xl font-bold mb-sm">Automated Fees</h3>
              <p className="text-white/80">Track pending dues, record manual payment (UPI/Cash), auto-suspend overdue seats, and send WhatsApp reminders in one click.</p>
            </div>
            {/* Feature 3 */}
            <div className="md:col-span-4 bg-white p-xxl rounded-xl bento-card border border-outline-variant/50 shadow-sm">
              <div className="w-12 h-12 bg-surface-container-high rounded-lg flex items-center justify-center mb-lg">
                <span className="material-symbols-outlined text-primary text-2xl">event_seat</span>
              </div>
              <h3 className="text-xl font-bold mb-sm text-primary">Visual Seat Management</h3>
              <p className="text-on-surface-variant">A visual seat grid showing Occupied (🟢), Vacant (🔴), and Reserved (🟡) seats. Swap student seats instantly.</p>
            </div>
            {/* Large Aesthetic Card */}
            <div className="md:col-span-8 bg-primary-container p-xxl rounded-xl bento-card border border-outline text-white flex flex-col justify-center">
              <div className="flex items-center gap-lg">
                <div className="flex-1">
                  <h3 className="text-2xl font-bold mb-sm">Multi-Tenant Isolation</h3>
                  <p className="text-on-primary-container">Secure Row Level Security (RLS) ensures your library data is completely private. Access your seat builder, schedules, and billing data in confidence.</p>
                </div>
                <div className="hidden sm:block">
                  <div className="w-24 h-24 border-4 border-secondary/30 rounded-full flex items-center justify-center">
                    <span className="material-symbols-outlined text-secondary text-4xl">rocket_launch</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-xxl max-w-7xl mx-auto px-margin-mobile md:px-margin-desktop">
        <div className="text-center mb-xxl">
          <h2 className="text-3xl font-bold text-primary mb-md">Go Live in 3 Simple Steps</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-xxl relative">
          <div className="hidden md:block absolute top-12 left-1/4 right-1/4 h-px border-t-2 border-dashed border-outline-variant/50 -z-10"></div>
          <div className="text-center group">
            <div className="w-20 h-20 bg-white border border-outline-variant rounded-full flex items-center justify-center mx-auto mb-lg group-hover:border-secondary transition-colors duration-300">
              <span className="text-xl font-bold text-secondary">01</span>
            </div>
            <h4 className="text-xl font-bold mb-sm">Setup Space</h4>
            <p className="text-on-surface-variant text-sm">Configure your library’s floor plan, seat grid (rows x columns), and custom shifts timings.</p>
          </div>
          <div className="text-center group">
            <div className="w-20 h-20 bg-white border border-outline-variant rounded-full flex items-center justify-center mx-auto mb-lg group-hover:border-secondary transition-colors duration-300">
              <span className="text-xl font-bold text-secondary">02</span>
            </div>
            <h4 className="text-xl font-bold mb-sm">Enroll Students</h4>
            <p className="text-on-surface-variant text-sm">Register students manually or share a registration link so they can fill their own details.</p>
          </div>
          <div className="text-center group">
            <div className="w-20 h-20 bg-white border border-outline-variant rounded-full flex items-center justify-center mx-auto mb-lg group-hover:border-secondary transition-colors duration-300">
              <span className="text-xl font-bold text-secondary">03</span>
            </div>
            <h4 className="text-xl font-bold mb-sm">Manage & Automate</h4>
            <p className="text-on-surface-variant text-sm">Mark attendance, check payment due dates, send WhatsApp fee alerts, and review library statistics.</p>
          </div>
        </div>
      </section>

      {/* Social Proof / Testimonials */}
      <section id="testimonials" className="py-xxl bg-surface-container-high/50 overflow-hidden">
        <div className="max-w-7xl mx-auto px-margin-desktop">
          <div className="flex flex-col md:flex-row items-end justify-between mb-xxl gap-lg">
            <div className="max-w-xl">
              <h2 className="text-3xl font-bold text-primary">Loved by Library Owners</h2>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
            <div className="bg-white p-xxl rounded-xl border border-outline-variant shadow-sm italic text-on-surface-variant">
              <div className="flex text-secondary mb-md">
                {[...Array(5)].map((_, i) => (
                  <span key={i} className="material-symbols-outlined fill text-yellow-500" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                ))}
              </div>
              <p className="text-lg mb-xl">&quot;LunaLib completely transformed how I track attendance. The automated fee reminders saved me hours of manual follow-ups every single month.&quot;</p>
              <div className="flex items-center gap-md">
                <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center text-white font-bold">R</div>
                <div>
                  <p className="font-bold text-primary">Rajesh Kumar</p>
                  <p className="text-sm text-on-surface-variant">Owner, Sunrise Library, Bijnor</p>
                </div>
              </div>
            </div>
            <div className="bg-white p-xxl rounded-xl border border-outline-variant shadow-sm italic text-on-surface-variant">
              <div className="flex text-secondary mb-md">
                {[...Array(5)].map((_, i) => (
                  <span key={i} className="material-symbols-outlined fill text-yellow-500" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                ))}
              </div>
              <p className="text-lg mb-xl">&quot;The visual seat layout builder is a game changer. I can easily reassign seats, check who is active, and update my shifts in real-time.&quot;</p>
              <div className="flex items-center gap-md">
                <div className="w-12 h-12 bg-secondary rounded-full flex items-center justify-center text-white font-bold">A</div>
                <div>
                  <p className="font-bold text-primary">Amit Sharma</p>
                  <p className="text-sm text-on-surface-variant">Founder, Study Circle, New Delhi</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-xxl max-w-7xl mx-auto px-margin-desktop">
        <div className="text-center mb-xxl">
          <h2 className="text-3xl font-bold text-primary mb-md">Simple, Transparent Pricing</h2>
          <p className="text-on-surface-variant">Start managing your library today. All plans include a 30-day free trial.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-lg items-stretch">
          {/* Starter */}
          <div className="p-xxl rounded-xl border border-outline-variant bg-white flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-semibold text-on-surface-variant uppercase tracking-widest mb-sm">Starter</h3>
              <div className="flex items-baseline gap-xs mb-lg">
                <span className="text-4xl font-bold text-primary">₹299</span>
                <span className="text-on-surface-variant text-sm">/mo</span>
              </div>
              <ul className="space-y-md mb-xxl">
                <li className="flex items-center gap-sm text-sm"><span className="material-symbols-outlined text-secondary text-base">check</span> Up to 30 seats</li>
                <li className="flex items-center gap-sm text-sm"><span className="material-symbols-outlined text-secondary text-base">check</span> Core seat & shift grid</li>
                <li className="flex items-center gap-sm text-sm"><span className="material-symbols-outlined text-secondary text-base">check</span> Student directory & onboarding</li>
                <li className="flex items-center gap-sm text-sm"><span className="material-symbols-outlined text-secondary text-base">check</span> Basic check-in & reports</li>
              </ul>
            </div>
            <Link href="/signup?plan=starter" className="w-full py-md border border-outline text-primary text-center rounded-lg font-semibold hover:bg-surface-container transition-colors">
              Start Free Trial
            </Link>
          </div>
          {/* Growth */}
          <div className="p-xxl rounded-xl border-2 border-secondary bg-white flex flex-col justify-between relative shadow-lg transform md:scale-105 z-10">
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-secondary text-on-secondary px-lg py-1 rounded-full text-[10px] font-bold uppercase tracking-widest">Most Popular</div>
            <div>
              <h3 className="text-sm font-semibold text-secondary uppercase tracking-widest mb-sm">Growth</h3>
              <div className="flex items-baseline gap-xs mb-lg">
                <span className="text-4xl font-bold text-primary">₹599</span>
                <span className="text-on-surface-variant text-sm">/mo</span>
              </div>
              <ul className="space-y-md mb-xxl">
                <li className="flex items-center gap-sm text-sm font-semibold"><span className="material-symbols-outlined text-secondary text-base">check</span> Up to 75 seats</li>
                <li className="flex items-center gap-sm text-sm"><span className="material-symbols-outlined text-secondary text-base">check</span> Automated fee tracking & alerts</li>
                <li className="flex items-center gap-sm text-sm"><span className="material-symbols-outlined text-secondary text-base">check</span> QR & GPS check-in system</li>
                <li className="flex items-center gap-sm text-sm"><span className="material-symbols-outlined text-secondary text-base">check</span> WhatsApp payment reminders</li>
              </ul>
            </div>
            <Link href="/signup?plan=growth" className="w-full py-md bg-secondary text-white text-center rounded-lg font-semibold hover:opacity-90 transition-opacity">
              Start Free Trial
            </Link>
          </div>
          {/* Pro */}
          <div className="p-xxl rounded-xl border border-outline-variant bg-white flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-semibold text-on-surface-variant uppercase tracking-widest mb-sm">Pro</h3>
              <div className="flex items-baseline gap-xs mb-lg">
                <span className="text-4xl font-bold text-primary">₹999</span>
                <span className="text-on-surface-variant text-sm">/mo</span>
              </div>
              <ul className="space-y-md mb-xxl">
                <li className="flex items-center gap-sm text-sm"><span className="material-symbols-outlined text-secondary text-base">check</span> Up to 150 seats</li>
                <li className="flex items-center gap-sm text-sm"><span className="material-symbols-outlined text-secondary text-base">check</span> All Growth plan features</li>
                <li className="flex items-center gap-sm text-sm"><span className="material-symbols-outlined text-secondary text-base">check</span> Premium support & seat analytics</li>
                <li className="flex items-center gap-sm text-sm"><span className="material-symbols-outlined text-secondary text-base">check</span> PDF receipt generation</li>
              </ul>
            </div>
            <Link href="/signup?plan=pro" className="w-full py-md border border-outline text-primary text-center rounded-lg font-semibold hover:bg-surface-container transition-colors">
              Start Free Trial
            </Link>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-xxl bg-primary text-on-primary text-center px-margin-mobile">
        <div className="max-w-3xl mx-auto space-y-lg">
          <h2 className="text-3xl md:text-4xl font-bold">Ready to transform your library?</h2>
          <p className="text-lg text-on-primary-container">Join hundreds of library owners who have upgraded their management game with LunaLib.</p>
          <div className="flex flex-col sm:flex-row justify-center gap-md pt-md">
            <Link href="/signup" className="bg-secondary text-white px-xxl py-md rounded-lg font-semibold hover:scale-[1.05] transition-transform">
              Get Started Free
            </Link>
            <a href="#pricing" className="border border-outline-variant text-white px-xxl py-md rounded-lg font-semibold hover:bg-white/10 transition-colors">
              View Plans
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full py-xl px-margin-desktop flex flex-col md:flex-row justify-between items-center gap-md bg-primary border-t border-outline-variant/10 text-white">
        <div className="flex items-center gap-sm">
          <img src="/luna.logo.png" alt="LunaLib Logo" className="h-6 w-auto object-contain brightness-0 invert" />
          <span className="font-sans text-xl font-bold">LunaLib</span>
        </div>
        <div className="flex gap-xl flex-wrap justify-center">
          <a className="text-sm text-surface-variant/80 hover:text-white transition-opacity" href="#">Privacy Policy</a>
          <a className="text-sm text-surface-variant/80 hover:text-white transition-opacity" href="#">Terms of Service</a>
          <a className="text-sm text-surface-variant/80 hover:text-white transition-opacity" href="#">Support</a>
          <a className="text-sm text-surface-variant/80 hover:text-white transition-opacity" href="#">Contact Us</a>
        </div>
        <p className="text-sm text-surface-variant/80">© 2026 LunaLib Systems. All rights reserved.</p>
      </footer>
    </div>
  );
}
