"use client";

import React, { useState } from "react";
import Link from "next/link";

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annually">("monthly");

  const plans = [
    {
      name: "Starter",
      description: "Perfect for small reading rooms or newly opened spaces.",
      price: {
        monthly: 299,
        annually: 239, // ~20% discount
      },
      features: [
        "Up to 30 study seats",
        "Visual seat layout grid",
        "Active shifts scheduling",
        "Student directory & database",
        "Basic attendance tracking",
        "Standard email support",
      ],
      cta: "Start Starter Trial",
      planId: "starter",
      popular: false,
    },
    {
      name: "Growth",
      description: "Our most popular plan, built for growing library spaces.",
      price: {
        monthly: 599,
        annually: 479, // ~20% discount
      },
      features: [
        "Up to 75 study seats",
        "Automated fee tracking & dues",
        "One-click WhatsApp reminders",
        "QR & GPS check-in system",
        "Advanced attendance analytics",
        "Priority email & chat support",
      ],
      cta: "Start Growth Trial",
      planId: "growth",
      popular: true,
    },
    {
      name: "Pro",
      description: "For high-density reading rooms requiring advanced operations.",
      price: {
        monthly: 999,
        annually: 799, // ~20% discount
      },
      features: [
        "Up to 150 study seats",
        "Everything in Growth plan",
        "PDF receipt & invoice generation",
        "Seat booking occupancy analytics",
        "Multiple operator accounts",
        "24/7 dedicated support representative",
      ],
      cta: "Start Pro Trial",
      planId: "pro",
      popular: false,
    },
  ];

  const faqs = [
    {
      q: "Can I upgrade or downgrade my plan later?",
      a: "Yes! You can easily upgrade, downgrade, or cancel your subscription at any time directly from your library owner settings billing panel. Changes are pro-rated instantly.",
    },
    {
      q: "How does the 30-day free trial work?",
      a: "You get full, unrestricted access to all features of your selected plan for 30 days. No credit card is required to sign up. We will notify you before your trial expires.",
    },
    {
      q: "What payment methods do you support?",
      a: "We support all major payment networks, including UPI, NetBanking, credit/debit cards, and digital wallets, processed securely through Stripe/Razorpay.",
    },
    {
      q: "Is my library data secure?",
      a: "Absolutely. We enforce Row Level Security (RLS) on all database tables, and all network connections are encrypted via SSL. Your data is strictly private and isolated.",
    },
  ];

  return (
    <div className="bg-surface font-sans text-on-surface min-h-screen pb-xxl">
      {/* Top Header Navigation */}
      <nav className="bg-surface/85 backdrop-blur-md border-b border-outline-variant/30 sticky top-0 left-0 w-full z-50 flex justify-between items-center px-margin-mobile md:px-margin-desktop h-20 max-w-7xl mx-auto right-0 shadow-sm">
        <Link href="/" className="flex items-center gap-sm">
          <img src="/luna.logo.png" alt="LunaLib Logo" className="h-8 w-auto object-contain" />
          <span className="font-sans text-2xl font-bold text-secondary">LunaLib</span>
        </Link>
        <Link href="/" className="flex items-center gap-xs font-semibold text-primary hover:text-secondary transition-colors text-sm">
          <span className="material-symbols-outlined text-base">arrow_back</span>
          Back to Home
        </Link>
      </nav>

      {/* Main Pricing Header */}
      <header className="max-w-4xl mx-auto text-center pt-xl pb-lg px-margin-mobile">
        <h1 className="text-4xl md:text-5xl font-bold text-primary tracking-tight mb-md">
          Simple, Transparent Pricing
        </h1>
        <p className="text-lg text-on-surface-variant max-w-xl mx-auto mb-xl">
          Choose the right plan to manage your reading room space. Start with a 30-day free trial. No credit card required.
        </p>

        {/* Monthly / Annually Billing Toggle */}
        <div className="flex items-center justify-center gap-md">
          <span className={`text-sm font-semibold transition-colors ${billingCycle === "monthly" ? "text-primary" : "text-on-surface-variant"}`}>
            Bill Monthly
          </span>
          <button
            onClick={() => setBillingCycle(billingCycle === "monthly" ? "annually" : "monthly")}
            className="w-14 h-8 bg-surface-container border border-outline-variant rounded-full relative flex items-center p-1 focus:outline-none transition-all"
          >
            <div
              className={`w-6 h-6 bg-secondary rounded-full shadow-md transition-transform duration-300 transform ${
                billingCycle === "annually" ? "translate-x-6" : "translate-x-0"
              }`}
            />
          </button>
          <span className={`text-sm font-semibold flex items-center gap-xs transition-colors ${billingCycle === "annually" ? "text-primary" : "text-on-surface-variant"}`}>
            Bill Annually
            <span className="bg-green-100 text-green-700 text-[10px] font-bold px-sm py-0.5 rounded-full uppercase">
              Save 20%
            </span>
          </span>
        </div>
      </header>

      {/* Plans Container */}
      <main className="max-w-6xl mx-auto px-margin-mobile md:px-margin-desktop grid grid-cols-1 md:grid-cols-3 gap-lg items-stretch pt-md pb-xxl">
        {plans.map((plan) => {
          const currentPrice = plan.price[billingCycle];
          return (
            <div
              key={plan.name}
              className={`bg-white rounded-xl border flex flex-col justify-between p-lg md:p-xl transition-all relative ${
                plan.popular
                  ? "border-2 border-secondary shadow-xl md:scale-105 z-10"
                  : "border-outline-variant/60 shadow-sm hover:shadow-md"
              }`}
            >
              {plan.popular && (
                <span className="absolute -top-4 left-1/2 -translate-x-1/2 bg-secondary text-on-secondary px-lg py-1 rounded-full text-[10px] font-bold uppercase tracking-widest">
                  Most Popular
                </span>
              )}
              
              <div className="space-y-lg">
                {/* Plan Header */}
                <div>
                  <h3 className={`text-xl font-bold uppercase tracking-wide ${plan.popular ? "text-secondary" : "text-primary"}`}>
                    {plan.name}
                  </h3>
                  <p className="text-xs text-on-surface-variant leading-relaxed mt-xs">
                    {plan.description}
                  </p>
                </div>

                {/* Price Display */}
                <div className="flex items-baseline gap-xs">
                  <span className="text-4xl font-extrabold text-primary">₹{currentPrice}</span>
                  <span className="text-on-surface-variant text-sm font-medium">/mo</span>
                </div>

                {/* Features List */}
                <ul className="space-y-md border-t border-outline-variant/20 pt-lg">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-sm text-sm">
                      <span className="material-symbols-outlined text-secondary shrink-0 text-base mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                        check_circle
                      </span>
                      <span className="text-on-surface-variant leading-tight">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Action Button */}
              <div className="pt-xl">
                <Link
                  href={`/signup?plan=${plan.planId}`}
                  className={`w-full py-3 rounded-lg font-bold text-sm block text-center transition-all ${
                    plan.popular
                      ? "bg-secondary text-white hover:bg-opacity-95 shadow-md hover:scale-[1.02] transform"
                      : "bg-surface-container hover:bg-surface-container-high border border-outline-variant/60 text-primary"
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            </div>
          );
        })}
      </main>

      {/* FAQ Section */}
      <section className="max-w-4xl mx-auto px-margin-mobile md:px-margin-desktop pt-xl border-t border-outline-variant/30">
        <h2 className="text-2xl font-bold text-primary text-center mb-xl">Frequently Asked Questions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
          {faqs.map((faq, i) => (
            <div key={i} className="bg-white p-lg rounded-xl border border-outline-variant/30 shadow-sm space-y-sm">
              <h3 className="font-bold text-primary text-sm flex items-center gap-xs">
                <span className="material-symbols-outlined text-secondary text-base">help</span>
                {faq.q}
              </h3>
              <p className="text-xs text-on-surface-variant leading-relaxed pl-6">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
