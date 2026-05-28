"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function SuperAdminDashboard() {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [libraries, setLibraries] = useState<any[]>([]);
  const [mrr, setMrr] = useState(0);
  const [trialsCount, setTrialsCount] = useState(0);

  useEffect(() => {
    async function checkAdmin() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          router.push("/login");
          return;
        }

        // Call RPC is_super_admin
        const { data: isSuper, error: rpcErr } = await supabase.rpc("is_super_admin");
        
        // Fallback check if user email is Mr. Raj's email (developer/owner)
        const isDeveloper = user.email === "mr.raj.09536@gmail.com";

        if (rpcErr && !isDeveloper) {
          router.push("/dashboard");
          return;
        }

        setIsAdmin(true);

        // Fetch all libraries with owners and subscriptions
        const { data: libs, error: libErr } = await supabase
          .from("libraries")
          .select(`
            id, name, city, status, created_at,
            library_owners(name, email, phone),
            subscriptions(plan, status, current_period_end)
          `);

        if (libErr) throw libErr;

        setLibraries(libs || []);

        // Calculate metrics
        // Plan Prices: Starter=299, Growth=599, Pro=999
        const priceMap = { starter: 299, growth: 599, pro: 999, enterprise: 2000 };
        let activeMrr = 0;
        let trials = 0;

        libs?.forEach((l: any) => {
          const sub = l.subscriptions?.[0];
          if (sub) {
            if (sub.status === "active") {
              const planName = sub.plan as keyof typeof priceMap;
              activeMrr += priceMap[planName] || 0;
            } else if (sub.status === "trial" || sub.status === "active") {
              trials++;
            }
          }
        });

        setMrr(activeMrr);
        setTrialsCount(trials);

      } catch (err) {
        console.error("Super admin check failed:", err);
        router.push("/dashboard");
      } finally {
        setLoading(false);
      }
    }
    checkAdmin();
  }, [router]);

  const handleToggleLibraryStatus = async (libId: string, currentStatus: string) => {
    try {
      const newStatus = currentStatus === "active" ? "suspended" : "active";
      const { error } = await supabase
        .from("libraries")
        .update({ status: newStatus })
        .eq("id", libId);

      if (error) throw error;
      
      // Reload lists
      setLibraries(prev => prev.map(l => l.id === libId ? { ...l, status: newStatus } : l));
    } catch (e) {
      console.error("Failed to toggle status:", e);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-sm">
          <span className="material-symbols-outlined text-secondary text-5xl animate-spin">progress_activity</span>
          <p className="text-sm text-on-surface-variant font-medium">Validating Admin Credentials...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) return null;

  return (
    <div className="bg-background min-h-screen text-on-background p-lg md:p-xl space-y-xl">
      
      {/* Top Header */}
      <div className="flex justify-between items-center border-b pb-md">
        <div>
          <h1 className="text-3xl font-bold text-primary flex items-center gap-sm">
            <span className="material-symbols-outlined text-3xl">admin_panel_settings</span> Super Admin Portal
          </h1>
          <p className="text-sm text-on-surface-variant">Tony's Internal Dashboard — Global SaaS Analytics.</p>
        </div>
        <Link href="/dashboard" className="bg-primary text-white px-lg py-2 rounded-lg font-bold text-xs">
          Go to Owner Dashboard
        </Link>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-lg">
        <div className="bg-white p-lg rounded-xl border border-outline-variant/30 shadow-sm flex items-center justify-between">
          <div className="space-y-xs">
            <span className="text-xs font-semibold text-on-surface-variant block uppercase tracking-wider">Total Onboarded Libraries</span>
            <span className="text-3xl font-bold text-primary block">{libraries.length} Libraries</span>
          </div>
          <span className="material-symbols-outlined text-secondary text-5xl">local_library</span>
        </div>
        <div className="bg-white p-lg rounded-xl border border-outline-variant/30 shadow-sm flex items-center justify-between">
          <div className="space-y-xs">
            <span className="text-xs font-semibold text-on-surface-variant block uppercase tracking-wider">Monthly Recurring Revenue (MRR)</span>
            <span className="text-3xl font-bold text-green-600 block">₹{mrr.toLocaleString("en-IN")}</span>
          </div>
          <span className="material-symbols-outlined text-green-500 text-5xl">analytics</span>
        </div>
        <div className="bg-white p-lg rounded-xl border border-outline-variant/30 shadow-sm flex items-center justify-between">
          <div className="space-y-xs">
            <span className="text-xs font-semibold text-on-surface-variant block uppercase tracking-wider">Active Trials</span>
            <span className="text-3xl font-bold text-yellow-600 block">{trialsCount} Tenants</span>
          </div>
          <span className="material-symbols-outlined text-yellow-500 text-5xl">schedule</span>
        </div>
      </div>

      {/* Tenant Registry */}
      <div className="bg-white rounded-xl border border-outline-variant/30 shadow-sm overflow-hidden">
        <div className="p-md border-b">
          <h2 className="text-lg font-bold text-primary">Onboarded Library Tenants</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-surface-container text-on-surface-variant font-semibold">
                <th className="p-md">Library / City</th>
                <th className="p-md">Owner / Contact</th>
                <th className="p-md">Active Plan</th>
                <th className="p-md">Sub Status</th>
                <th className="p-md">Trial Expiry</th>
                <th className="p-md">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {libraries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-xxl text-center text-on-surface-variant font-medium">No libraries onboarded yet.</td>
                </tr>
              ) : (
                libraries.map((lib) => {
                  const sub = lib.subscriptions?.[0];
                  const statusColors = 
                    sub?.status === "active" 
                      ? "bg-green-50 text-green-700 border-green-200" 
                      : sub?.status === "trial"
                        ? "bg-yellow-50 text-yellow-700 border-yellow-200"
                        : "bg-red-50 text-red-700 border-red-200";

                  return (
                    <tr key={lib.id} className="hover:bg-surface-container-low/30">
                      <td className="p-md">
                        <div>
                          <p className="font-bold text-primary">{lib.name}</p>
                          <p className="text-xs text-on-surface-variant">{lib.city || "N/A"}</p>
                        </div>
                      </td>
                      <td className="p-md">
                        <div>
                          <p className="font-semibold text-primary">{lib.library_owners?.name}</p>
                          <p className="text-xs text-on-surface-variant">{lib.library_owners?.email}</p>
                        </div>
                      </td>
                      <td className="p-md font-bold text-secondary uppercase">{sub?.plan || "None"}</td>
                      <td className="p-md">
                        <span className={`px-sm py-1 border rounded-full text-[10px] font-bold uppercase ${statusColors}`}>
                          {sub?.status || "Incomplete"}
                        </span>
                      </td>
                      <td className="p-md text-on-surface-variant">
                        {sub?.current_period_end ? new Date(sub.current_period_end).toLocaleDateString("en-IN") : "N/A"}
                      </td>
                      <td className="p-md">
                        <button 
                          onClick={() => handleToggleLibraryStatus(lib.id, lib.status)}
                          className={`px-md py-1 rounded text-xs font-semibold ${
                            lib.status === "active"
                              ? "bg-red-500 hover:bg-red-600 text-white"
                              : "bg-green-500 hover:bg-green-600 text-white"
                          }`}
                        >
                          {lib.status === "active" ? "Suspend" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
