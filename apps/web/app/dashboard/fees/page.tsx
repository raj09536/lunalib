"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function FeesManagement() {
  const [feePlans, setFeePlans] = useState<any[]>([]);
  const [feeRecords, setFeeRecords] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [shifts, setShifts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [libraryId, setLibraryId] = useState<string | null>(null);

  // Modal / Input states
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [updating, setUpdating] = useState(false);

  // New Plan Form states
  const [planName, setPlanName] = useState("");
  const [planShiftId, setPlanShiftId] = useState("");
  const [planDuration, setPlanDuration] = useState<"monthly" | "quarterly" | "yearly">("monthly");
  const [planAmount, setPlanAmount] = useState("");

  // Record Payment Form states
  const [payStudentId, setPayStudentId] = useState("");
  const [payPlanId, setPayPlanId] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payDueDate, setPayDueDate] = useState("");
  const [payMethod, setPayMethod] = useState<"cash" | "upi" | "online">("upi");

  const fetchFeesData = async () => {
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
        .select("id")
        .eq("owner_id", owner.id)
        .single();
      if (!library) return;

      setLibraryId(library.id);

      // 1. Fetch fee plans
      const { data: plans } = await supabase
        .from("fee_plans")
        .select("id, name, duration, amount, shift_id, shifts(name)")
        .eq("library_id", library.id);

      // 2. Fetch fee records
      const { data: records } = await supabase
        .from("fee_records")
        .select("id, amount, due_date, paid_at, method, receipt_url, status, student_id, students(name, phone), fee_plan_id, fee_plans(name)")
        .eq("library_id", library.id)
        .order("due_date", { ascending: true });

      // 3. Fetch active students
      const { data: studentsList } = await supabase
        .from("students")
        .select("id, name, phone")
        .eq("library_id", library.id)
        .eq("status", "active");

      // 4. Fetch shifts
      const { data: shiftsList } = await supabase
        .from("shifts")
        .select("id, name")
        .eq("library_id", library.id);

      setFeePlans(plans || []);
      setFeeRecords(records || []);
      setStudents(studentsList || []);
      setShifts(shiftsList || []);

    } catch (e) {
      console.error("Error loading fees data:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeesData();
  }, []);

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!libraryId) return;
    setUpdating(true);

    try {
      const { error } = await supabase
        .from("fee_plans")
        .insert({
          library_id: libraryId,
          name: planName || `${planDuration.toUpperCase()} Plan`,
          shift_id: planShiftId || null,
          duration: planDuration,
          amount: parseFloat(planAmount),
        });

      if (error) throw error;

      await fetchFeesData();
      setShowPlanModal(false);
      setPlanName("");
      setPlanShiftId("");
      setPlanAmount("");
    } catch (err) {
      console.error("Error creating fee plan:", err);
    } finally {
      setUpdating(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!libraryId) return;
    setUpdating(true);

    try {
      const { error } = await supabase
        .from("fee_records")
        .insert({
          library_id: libraryId,
          student_id: payStudentId,
          fee_plan_id: payPlanId || null,
          amount: parseFloat(payAmount),
          due_date: payDueDate,
          paid_at: new Date().toISOString(),
          method: payMethod,
          status: "paid",
        });

      if (error) throw error;

      await fetchFeesData();
      setShowPaymentModal(false);
      setPayStudentId("");
      setPayPlanId("");
      setPayAmount("");
      setPayDueDate("");
    } catch (err) {
      console.error("Error recording payment:", err);
    } finally {
      setUpdating(false);
    }
  };

  const handleMarkAsPaid = async (recordId: string, amount: number, method: "cash" | "upi") => {
    try {
      const { error } = await supabase
        .from("fee_records")
        .update({
          status: "paid",
          paid_at: new Date().toISOString(),
          method,
        })
        .eq("id", recordId);

      if (error) throw error;
      await fetchFeesData();
    } catch (err) {
      console.error("Error updating payment status:", err);
    }
  };

  const generateReceiptPDF = (record: any) => {
    // Generate a printable receipt view in a new window
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Payment Receipt — LunaLib</title>
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
          <script src="https://cdn.tailwindcss.com"></script>
        </head>
        <body class="bg-gray-100 p-8 font-['Inter']">
          <div class="max-w-lg mx-auto bg-white p-8 rounded-xl shadow border">
            <div class="flex justify-between items-center border-b pb-4">
              <div>
                <h1 class="text-xl font-bold text-slate-800">LUNALIB FEE RECEIPT</h1>
                <p class="text-xs text-gray-500">Official Payment Confirmation</p>
              </div>
              <span class="text-green-600 font-bold text-sm bg-green-50 px-3 py-1 rounded-full uppercase">PAID</span>
            </div>
            
            <div class="my-6 space-y-3 text-sm">
              <div class="flex justify-between"><span class="text-gray-500">Student Name:</span><span class="font-bold text-slate-800">${record.students?.name}</span></div>
              <div class="flex justify-between"><span class="text-gray-500">Mobile No:</span><span class="font-bold text-slate-800">${record.students?.phone}</span></div>
              <div class="flex justify-between"><span class="text-gray-500">Plan Name:</span><span class="font-bold text-slate-800">${record.fee_plans?.name || "Library Seat Fee"}</span></div>
              <div class="flex justify-between"><span class="text-gray-500">Payment Date:</span><span class="font-bold text-slate-800">${new Date(record.paid_at).toLocaleDateString("en-IN")}</span></div>
              <div class="flex justify-between"><span class="text-gray-500">Payment Mode:</span><span class="font-bold text-slate-800 uppercase">${record.method}</span></div>
            </div>

            <div class="border-t pt-4 flex justify-between items-center bg-gray-50 p-4 rounded-lg">
              <span class="font-semibold text-slate-800">Amount Paid:</span>
              <span class="text-2xl font-bold text-slate-800">INR ${record.amount}</span>
            </div>

            <p class="text-center text-[10px] text-gray-400 mt-8">Thank you for studying with us. Generated via LunaLib SaaS.</p>
            
            <div class="mt-6 flex justify-center">
              <button onclick="window.print()" class="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-bold text-xs">Print Receipt</button>
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <span className="material-symbols-outlined text-secondary text-5xl animate-spin">progress_activity</span>
      </div>
    );
  }

  // Calculate metrics
  const totalCollected = feeRecords
    .filter(f => f.status === "paid")
    .reduce((sum, f) => sum + Number(f.amount), 0);

  const pendingDues = feeRecords
    .filter(f => f.status === "unpaid")
    .reduce((sum, f) => sum + Number(f.amount), 0);

  const overdueCount = feeRecords
    .filter(f => f.status === "unpaid" && new Date(f.due_date) < new Date())
    .length;

  return (
    <div className="space-y-xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-md">
        <div>
          <h1 className="text-3xl font-bold text-primary">Fees & Payments</h1>
          <p className="text-sm text-on-surface-variant">Manage fee configuration, record payments, and track overdue students.</p>
        </div>
        <div className="flex gap-sm">
          <button 
            onClick={() => setShowPlanModal(true)}
            className="border border-outline text-primary px-lg py-3 rounded-lg font-bold hover:bg-surface-container flex items-center gap-xs"
          >
            <span className="material-symbols-outlined text-sm">settings</span> Manage Pricing Plans
          </button>
          <button 
            onClick={() => setShowPaymentModal(true)}
            className="bg-primary text-on-primary px-lg py-3 rounded-lg font-bold hover:bg-slate-800 flex items-center gap-xs"
          >
            <span className="material-symbols-outlined text-sm">currency_rupee</span> Record Payment
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-lg">
        <div className="bg-white p-lg rounded-xl border border-outline-variant/30 shadow-sm flex items-center justify-between">
          <div className="space-y-xs">
            <span className="text-xs font-semibold text-on-surface-variant block uppercase tracking-wider">Total Collected</span>
            <span className="text-2xl font-bold text-green-600 block">₹{totalCollected.toLocaleString("en-IN")}</span>
          </div>
          <span className="material-symbols-outlined text-green-500 text-4xl">payments</span>
        </div>
        <div className="bg-white p-lg rounded-xl border border-outline-variant/30 shadow-sm flex items-center justify-between">
          <div className="space-y-xs">
            <span className="text-xs font-semibold text-on-surface-variant block uppercase tracking-wider">Pending Dues</span>
            <span className="text-2xl font-bold text-yellow-600 block">₹{pendingDues.toLocaleString("en-IN")}</span>
          </div>
          <span className="material-symbols-outlined text-yellow-500 text-4xl">pending_actions</span>
        </div>
        <div className="bg-white p-lg rounded-xl border border-outline-variant/30 shadow-sm flex items-center justify-between">
          <div className="space-y-xs">
            <span className="text-xs font-semibold text-on-surface-variant block uppercase tracking-wider">Overdue Alerts</span>
            <span className="text-2xl font-bold text-red-600 block">{overdueCount} Students</span>
          </div>
          <span className="material-symbols-outlined text-red-500 text-4xl">error_outline</span>
        </div>
      </div>

      {/* Payments Ledger Table */}
      <div className="bg-white rounded-xl border border-outline-variant/30 shadow-sm overflow-hidden">
        <div className="p-md border-b border-outline-variant/30">
          <h2 className="text-lg font-bold text-primary">Fee Ledgers & Records</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-surface-container text-on-surface-variant font-semibold">
                <th className="p-md">Student</th>
                <th className="p-md">Fee Plan</th>
                <th className="p-md">Amount</th>
                <th className="p-md">Due Date</th>
                <th className="p-md">Status</th>
                <th className="p-md">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {feeRecords.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-xxl text-center text-on-surface-variant font-medium">
                    No fee records registered yet.
                  </td>
                </tr>
              ) : (
                feeRecords.map((record) => {
                  const isOverdue = record.status === "unpaid" && new Date(record.due_date) < new Date();
                  const statusColors = 
                    record.status === "paid" 
                      ? "bg-green-50 text-green-700 border-green-200" 
                      : isOverdue
                        ? "bg-red-50 text-red-700 border-red-200 animate-pulse"
                        : "bg-yellow-50 text-yellow-700 border-yellow-200";

                  return (
                    <tr key={record.id} className="hover:bg-surface-container-low/30">
                      <td className="p-md">
                        <div>
                          <p className="font-bold text-primary">{record.students?.name}</p>
                          <p className="text-xs text-on-surface-variant">{record.students?.phone}</p>
                        </div>
                      </td>
                      <td className="p-md text-primary font-medium">{record.fee_plans?.name || "Library seat fee"}</td>
                      <td className="p-md font-bold text-primary">₹{record.amount}</td>
                      <td className="p-md text-on-surface-variant">
                        {new Date(record.due_date).toLocaleDateString("en-IN")}
                      </td>
                      <td className="p-md">
                        <span className={`px-sm py-1 border rounded-full text-xs font-bold uppercase ${statusColors}`}>
                          {record.status === "unpaid" && isOverdue ? "Overdue" : record.status}
                        </span>
                      </td>
                      <td className="p-md flex gap-sm">
                        {record.status === "paid" ? (
                          <button 
                            onClick={() => generateReceiptPDF(record)}
                            className="border border-outline text-primary px-sm py-1 rounded text-xs font-bold hover:bg-surface-container flex items-center gap-xs"
                          >
                            <span className="material-symbols-outlined text-xs">download</span> Receipt
                          </button>
                        ) : (
                          <>
                            <button 
                              onClick={() => handleMarkAsPaid(record.id, record.amount, "upi")}
                              className="bg-primary hover:bg-slate-800 text-white px-sm py-1 rounded text-xs font-semibold"
                            >
                              Receive UPI
                            </button>
                            <button 
                              onClick={() => handleMarkAsPaid(record.id, record.amount, "cash")}
                              className="border border-outline text-primary px-sm py-1 rounded text-xs font-semibold hover:bg-surface-container"
                            >
                              Receive Cash
                            </button>
                            <a 
                              href={`https://wa.me/${record.students?.phone}?text=Dear%20${record.students?.name},%20your%20study%20library%20fee%20of%20INR%20${record.amount}%20is%20pending.%20Please%20pay%20by%20${new Date(record.due_date).toLocaleDateString("en-IN")}.`}
                              target="_blank"
                              className="bg-green-500 hover:bg-green-600 text-white px-sm py-1 rounded text-xs font-bold flex items-center gap-xs"
                            >
                              <span className="material-symbols-outlined text-xs">chat</span> Send Alert
                            </a>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PLAN CONFIGURATION MODAL */}
      {showPlanModal && (
        <div className="fixed inset-0 bg-primary/45 backdrop-blur-sm z-50 flex items-center justify-center p-md">
          <div className="bg-white p-lg md:p-xl rounded-xl max-w-md w-full border border-outline-variant shadow-2xl space-y-md">
            <div className="flex justify-between items-center border-b pb-xs">
              <h3 className="text-lg font-bold text-primary">Manage Pricing Plans</h3>
              <button onClick={() => setShowPlanModal(false)} className="material-symbols-outlined">close</button>
            </div>
            
            {/* Existing plans list */}
            <div className="space-y-sm max-h-40 overflow-y-auto">
              <p className="text-xs font-semibold text-on-surface-variant uppercase">Current Plans</p>
              {feePlans.map(plan => (
                <div key={plan.id} className="p-xs bg-surface-container-low rounded border flex justify-between items-center text-xs font-medium">
                  <div>
                    <span className="font-bold text-primary block">{plan.name}</span>
                    <span className="text-[10px] text-on-surface-variant">{plan.shifts?.name || "All Shifts"} ({plan.duration})</span>
                  </div>
                  <span className="font-bold text-secondary text-sm">₹{plan.amount}</span>
                </div>
              ))}
            </div>

            {/* Create new plan form */}
            <form onSubmit={handleCreatePlan} className="space-y-sm pt-sm border-t border-outline-variant/30">
              <p className="text-xs font-semibold text-on-surface-variant uppercase">Add New Plan</p>
              <div className="grid grid-cols-2 gap-sm">
                <div className="space-y-xs">
                  <label className="text-[10px] font-bold text-on-surface-variant">Plan Name</label>
                  <input 
                    className="w-full px-sm py-1 border rounded text-xs bg-white"
                    placeholder="Monthly Slot 1"
                    required
                    value={planName}
                    onChange={(e) => setPlanName(e.target.value)}
                  />
                </div>
                <div className="space-y-xs">
                  <label className="text-[10px] font-bold text-on-surface-variant">Select Shift</label>
                  <select 
                    className="w-full px-sm py-1 border rounded text-xs bg-white"
                    value={planShiftId}
                    onChange={(e) => setPlanShiftId(e.target.value)}
                  >
                    <option value="">All Shifts</option>
                    {shifts.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-sm">
                <div className="space-y-xs">
                  <label className="text-[10px] font-bold text-on-surface-variant">Duration</label>
                  <select 
                    className="w-full px-sm py-1 border rounded text-xs bg-white"
                    value={planDuration}
                    onChange={(e) => setPlanDuration(e.target.value as any)}
                  >
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
                <div className="space-y-xs">
                  <label className="text-[10px] font-bold text-on-surface-variant">Amount (₹)</label>
                  <input 
                    type="number"
                    className="w-full px-sm py-1 border rounded text-xs bg-white"
                    placeholder="₹500"
                    required
                    value={planAmount}
                    onChange={(e) => setPlanAmount(e.target.value)}
                  />
                </div>
              </div>
              <button 
                type="submit" 
                disabled={updating}
                className="w-full py-2 bg-primary text-white rounded text-xs font-semibold hover:bg-slate-800 disabled:opacity-50"
              >
                Add Pricing Plan
              </button>
            </form>
          </div>
        </div>
      )}

      {/* RECORD PAYMENT MODAL */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-primary/45 backdrop-blur-sm z-50 flex items-center justify-center p-md">
          <form onSubmit={handleRecordPayment} className="bg-white p-lg md:p-xl rounded-xl max-w-md w-full border border-outline-variant shadow-2xl space-y-md">
            <div className="flex justify-between items-center border-b pb-xs">
              <h3 className="text-lg font-bold text-primary">Record Payment</h3>
              <button type="button" onClick={() => setShowPaymentModal(false)} className="material-symbols-outlined">close</button>
            </div>

            <div className="space-y-sm text-xs">
              <div className="space-y-xs">
                <label className="font-bold text-on-surface-variant">Select Student</label>
                <select 
                  className="w-full px-sm py-2 border rounded bg-white"
                  required
                  value={payStudentId}
                  onChange={(e) => setPayStudentId(e.target.value)}
                >
                  <option value="">Choose student...</option>
                  {students.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.phone})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-sm">
                <div className="space-y-xs">
                  <label className="font-bold text-on-surface-variant">Select Plan</label>
                  <select 
                    className="w-full px-sm py-2 border rounded bg-white"
                    value={payPlanId}
                    onChange={(e) => setPayPlanId(e.target.value)}
                  >
                    <option value="">Generic seat fee</option>
                    {feePlans.map(p => (
                      <option key={p.id} value={p.id}>{p.name} (₹{p.amount})</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-xs">
                  <label className="font-bold text-on-surface-variant">Amount (₹)</label>
                  <input 
                    type="number"
                    className="w-full px-sm py-2 border rounded bg-white"
                    placeholder="₹500"
                    required
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-sm">
                <div className="space-y-xs">
                  <label className="font-bold text-on-surface-variant">Due Date</label>
                  <input 
                    type="date"
                    className="w-full px-sm py-2 border rounded bg-white"
                    required
                    value={payDueDate}
                    onChange={(e) => setPayDueDate(e.target.value)}
                  />
                </div>
                <div className="space-y-xs">
                  <label className="font-bold text-on-surface-variant">Payment Mode</label>
                  <select 
                    className="w-full px-sm py-2 border rounded bg-white"
                    value={payMethod}
                    onChange={(e) => setPayMethod(e.target.value as any)}
                  >
                    <option value="upi">UPI</option>
                    <option value="cash">Cash</option>
                    <option value="online">Online</option>
                  </select>
                </div>
              </div>
            </div>

            <button 
              type="submit" 
              disabled={updating}
              className="w-full py-2.5 bg-primary text-white rounded font-semibold text-sm hover:bg-slate-800 disabled:opacity-50"
            >
              Record Payment
            </button>
          </form>
        </div>
      )}

    </div>
  );
}
