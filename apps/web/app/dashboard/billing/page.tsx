"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function BillingPage() {
  const [loading, setLoading] = useState(true);
  const [libraryName, setLibraryName] = useState("");
  const [subscription, setSubscription] = useState<any>(null);
  const [seatCount, setSeatCount] = useState(0);
  const [activeStudents, setActiveStudents] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchBillingData() {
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
          .select("id, name")
          .eq("owner_id", owner.id)
          .single();
        if (!library) return;

        setLibraryName(library.name);

        // Fetch subscription
        const { data: sub } = await supabase
          .from("subscriptions")
          .select("*")
          .eq("library_id", library.id)
          .single();
        setSubscription(sub);

        // Fetch generated seats count
        const { count: seats } = await supabase
          .from("seats")
          .select("*", { count: "exact", head: true })
          .eq("library_id", library.id);
        setSeatCount(seats || 0);

        // Fetch active students count
        const { count: activeSt } = await supabase
          .from("students")
          .select("*", { count: "exact", head: true })
          .eq("library_id", library.id)
          .eq("status", "active");
        setActiveStudents(activeSt || 0);

      } catch (err: any) {
        console.error("Failed to load billing data:", err);
        setError("Error loading subscription details.");
      } finally {
        setLoading(false);
      }
    }
    fetchBillingData();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <span className="material-symbols-outlined text-secondary text-5xl animate-spin">progress_activity</span>
      </div>
    );
  }

  // Plan configuration details for formatting
  const planDetails: any = {
    starter: {
      name: "Starter Plan",
      price: "₹299/mo",
      seatLimit: 30,
      description: "Best for small, cozy reading rooms starting their digital journey.",
      features: ["Up to 30 Seats", "Shift Management", "Notice Board Announcements", "Attendance Log System"],
    },
    growth: {
      name: "Growth Plan",
      price: "₹599/mo",
      seatLimit: 75,
      description: "Ideal for growing study centers needing intermediate capacity.",
      features: ["Up to 75 Seats", "Interactive Grid Seating", "Student Profiles Drawer", "Cloud File Uploads", "Priority Email Support"],
    },
    pro: {
      name: "Pro Plan",
      price: "₹999/mo",
      seatLimit: 150,
      description: "Powering larger institutions with high student density requirements.",
      features: ["Up to 150 Seats", "Seat Booking Controls", "Full Attendance Metrics", "Premium Custom Features", "24/7 Telephone Support"],
    },
  };

  const currentPlan = subscription?.plan ? subscription.plan.toLowerCase() : "starter";
  const planInfo = planDetails[currentPlan] || planDetails.starter;
  const isTrial = subscription?.razorpay_sub_id?.startsWith("sub_test_");

  return (
    <div className="space-y-xl max-w-6xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-primary">Billing & Plans</h1>
        <p className="text-sm text-on-surface-variant">Manage your SaaS billing details, workspace capacity, and subscription tiers.</p>
      </div>

      {error && (
        <div className="p-md bg-error-container text-on-error-container rounded-lg text-sm border border-error/10 flex items-center gap-sm">
          <span className="material-symbols-outlined text-base">error</span>
          <span>{error}</span>
        </div>
      )}

      {/* Main Dashboard Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-lg">
        
        {/* Left Card: Current Subscription Details */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-outline-variant/30 shadow-sm p-lg md:p-xl flex flex-col justify-between space-y-lg">
          <div className="space-y-md">
            <div className="flex justify-between items-start">
              <div>
                <span className="inline-block px-sm py-xs bg-secondary/10 text-secondary border border-secondary/20 rounded-full text-xs font-bold uppercase tracking-wider mb-xs">
                  {subscription?.status || "Active"}
                </span>
                <h2 className="text-2xl font-bold text-primary">{planInfo.name}</h2>
                <p className="text-xs text-on-surface-variant mt-1">{planInfo.description}</p>
              </div>
              <div className="text-right">
                <span className="text-3xl font-black text-primary">{planInfo.price}</span>
                <span className="text-xs text-on-surface-variant block">billed monthly</span>
              </div>
            </div>

            {/* Progress: Generated Seats vs Seat Limit */}
            <div className="space-y-sm pt-md border-t border-outline-variant/20">
              <div className="flex justify-between text-xs font-semibold text-primary">
                <span>SEAT USAGE / GENERATION</span>
                <span>{seatCount} / {planInfo.seatLimit} seats ({Math.round((seatCount / planInfo.seatLimit) * 100)}%)</span>
              </div>
              <div className="w-full h-3 bg-surface-container rounded-full overflow-hidden">
                <div 
                  className="h-full bg-secondary transition-all duration-500" 
                  style={{ width: `${Math.min((seatCount / planInfo.seatLimit) * 100, 100)}%` }}
                />
              </div>
              <p className="text-[11px] text-on-surface-variant">
                You have generated {seatCount} seats out of your plan limit of {planInfo.seatLimit} seats. Active students currently occupy {activeStudents} seats.
              </p>
            </div>
          </div>

          {/* Payment Method / Renewal Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-md pt-lg border-t border-outline-variant/20">
            <div>
              <span className="text-[10px] text-on-surface-variant uppercase tracking-wider block font-bold">NEXT INVOICE DUE DATE</span>
              <span className="text-base font-bold text-primary flex items-center gap-xs mt-1">
                <span className="material-symbols-outlined text-sm text-secondary">calendar_today</span>
                {subscription?.current_period_end 
                  ? new Date(subscription.current_period_end).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) 
                  : "N/A"}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-on-surface-variant uppercase tracking-wider block font-bold">PAYMENT DETAILS</span>
              <span className="text-base font-bold text-primary flex items-center gap-xs mt-1">
                <span className="material-symbols-outlined text-sm text-secondary">credit_card</span>
                {isTrial ? "Trial (Automatic Billing Enabled)" : "Razorpay Recurring Subscription"}
              </span>
            </div>
          </div>
        </div>

        {/* Right Card: Quick Invoice Summary */}
        <div className="bg-white rounded-xl border border-outline-variant/30 shadow-sm p-lg flex flex-col justify-between">
          <div className="space-y-md">
            <h3 className="text-lg font-bold text-primary">Plan Features Included</h3>
            <ul className="space-y-sm">
              {planInfo.features.map((feature: string, i: number) => (
                <li key={i} className="flex items-center gap-sm text-sm text-on-surface-variant">
                  <span className="material-symbols-outlined text-secondary text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-md border-t border-outline-variant/20 mt-lg">
            <span className="text-xs text-on-surface-variant block leading-relaxed">
              Need to adjust seat capacity? Upgrade or downgrade your plan anytime to instantly resize your capacity limits.
            </span>
          </div>
        </div>
      </div>

      {/* Tiers / Comparison Cards for Plan Upgrades */}
      <div className="space-y-lg pt-xl">
        <div>
          <h2 className="text-xl font-bold text-primary">Available SaaS Subscription Plans</h2>
          <p className="text-xs text-on-surface-variant">Select a higher tier when your workspace generated seats approach or exceed current limits.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-lg">
          {Object.keys(planDetails).map((planKey) => {
            const plan = planDetails[planKey];
            const isCurrent = planKey === currentPlan;

            return (
              <div 
                key={planKey}
                className={`bg-white rounded-xl border p-lg flex flex-col justify-between space-y-lg transition-all hover:shadow-md ${
                  isCurrent 
                    ? "border-secondary ring-1 ring-secondary" 
                    : "border-outline-variant/30"
                }`}
              >
                <div className="space-y-md">
                  <div className="flex justify-between items-center">
                    <span className="font-extrabold text-primary text-lg capitalize">{planKey}</span>
                    {isCurrent && (
                      <span className="px-sm py-xs bg-secondary text-white rounded text-[10px] font-bold uppercase tracking-wider">
                        Current Plan
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-on-surface-variant min-h-[36px]">{plan.description}</p>
                  
                  <div className="py-md border-y border-outline-variant/20">
                    <span className="text-3xl font-black text-primary">{plan.price}</span>
                    <span className="text-xs text-on-surface-variant"> / month</span>
                  </div>

                  <ul className="space-y-sm text-xs">
                    {plan.features.map((feat: string, j: number) => (
                      <li key={j} className="flex items-center gap-xs text-on-surface-variant">
                        <span className="material-symbols-outlined text-secondary text-xs">check</span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <button 
                    disabled={isCurrent}
                    onClick={() => alert(`Upgrading or switching plans can be completed by starting subscription integration. Currently active subscription is: ${currentPlan.toUpperCase()}.`)}
                    className={`w-full py-2.5 rounded-lg text-xs font-bold transition-all ${
                      isCurrent 
                        ? "bg-surface-container text-on-surface-variant cursor-default" 
                        : "bg-primary text-on-primary hover:bg-slate-800"
                    }`}
                  >
                    {isCurrent ? "Active Plan" : `Upgrade to ${planKey.charAt(0).toUpperCase() + planKey.slice(1)}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
