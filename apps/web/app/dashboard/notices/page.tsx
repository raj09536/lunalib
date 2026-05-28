"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function NoticesManagement() {
  const [notices, setNotices] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [libraryId, setLibraryId] = useState<string | null>(null);

  // New notice form states
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchNoticesData = async () => {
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

      // 1. Fetch notices list
      const { data: noticesList } = await supabase
        .from("notices")
        .select("id, title, body, created_at")
        .eq("library_id", library.id)
        .order("created_at", { ascending: false });

      // 2. Fetch active students phones for broadcast
      const { data: studentsList } = await supabase
        .from("students")
        .select("phone")
        .eq("library_id", library.id)
        .eq("status", "active");

      setNotices(noticesList || []);
      setStudents(studentsList || []);

    } catch (e) {
      console.error("Error loading notices:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNoticesData();
  }, []);

  const handleCreateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!libraryId) return;
    setSubmitting(true);
    setError(null);

    try {
      const { error: insertErr } = await supabase
        .from("notices")
        .insert({
          library_id: libraryId,
          title,
          body,
        });

      if (insertErr) throw insertErr;

      setTitle("");
      setBody("");
      await fetchNoticesData();
    } catch (err: any) {
      setError(err.message || "Failed to create notice.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteNotice = async (id: string) => {
    try {
      const { error: deleteErr } = await supabase
        .from("notices")
        .delete()
        .eq("id", id);

      if (deleteErr) throw deleteErr;
      await fetchNoticesData();
    } catch (e) {
      console.error("Error deleting notice:", e);
    }
  };

  const handleWhatsAppBroadcast = (notice: any) => {
    // Triggers WhatsApp Web with notice title and body pre-filled
    const message = `📢 *ANNOUNCEMENT: ${notice.title}*\n\n${notice.body}\n\n_Regards,\nLibrary Management_`;
    const encodedMsg = encodeURIComponent(message);
    
    // Open a share link
    window.open(`https://api.whatsapp.com/send?text=${encodedMsg}`, "_blank");
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <span className="material-symbols-outlined text-secondary text-5xl animate-spin">progress_activity</span>
      </div>
    );
  }

  return (
    <div className="space-y-xl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-primary">Notice Board</h1>
        <p className="text-sm text-on-surface-variant">Post updates, holiday notices, and announcements to the student dashboard.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg">
        {/* Left Side: Create Notice */}
        <div className="lg:col-span-4 bg-white p-lg rounded-xl border border-outline-variant/30 shadow-sm space-y-md h-fit">
          <h2 className="text-lg font-bold text-primary border-b pb-xs">Create Announcement</h2>
          
          {error && (
            <div className="p-sm bg-error-container text-on-error-container rounded-lg text-xs border border-error/10 flex items-center gap-xs">
              <span className="material-symbols-outlined text-base">error</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleCreateNotice} className="space-y-md">
            <div className="space-y-xs">
              <label className="text-xs font-semibold text-on-surface-variant">Notice Title</label>
              <input 
                className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-surface-container-lowest focus:border-secondary focus:ring-1 focus:ring-secondary"
                placeholder="e.g. Holiday Notice: Eid-ul-Fitr"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-xs">
              <label className="text-xs font-semibold text-on-surface-variant">Description / Message</label>
              <textarea 
                rows={5}
                className="w-full px-md py-2 border border-outline-variant rounded-lg outline-none text-sm bg-surface-container-lowest focus:border-secondary focus:ring-1 focus:ring-secondary resize-none"
                placeholder="Write notice details here..."
                required
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
            </div>
            <button 
              type="submit" 
              disabled={submitting}
              className="w-full py-2.5 bg-primary text-white rounded-lg font-semibold text-sm hover:bg-slate-800 disabled:opacity-50 flex items-center justify-center gap-xs"
            >
              <span>{submitting ? "Publishing..." : "Publish Notice"}</span>
              <span className="material-symbols-outlined text-sm">campaign</span>
            </button>
          </form>
        </div>

        {/* Right Side: Notices List */}
        <div className="lg:col-span-8 bg-white p-lg rounded-xl border border-outline-variant/30 shadow-sm space-y-md">
          <h2 className="text-lg font-bold text-primary border-b pb-xs">Published Announcements</h2>
          
          {notices.length === 0 ? (
            <div className="py-xxl text-center text-on-surface-variant space-y-xs">
              <span className="material-symbols-outlined text-4xl">campaign</span>
              <p className="text-sm font-semibold">No announcements posted yet.</p>
            </div>
          ) : (
            <div className="space-y-md">
              {notices.map((notice) => (
                <div key={notice.id} className="p-md bg-surface-container-low rounded-lg border border-outline-variant/30 relative flex flex-col justify-between gap-md group hover:border-secondary/30 transition-all">
                  <div className="space-y-xs">
                    <div className="flex justify-between items-start">
                      <h3 className="text-base font-bold text-primary">{notice.title}</h3>
                      <button 
                        onClick={() => handleDeleteNotice(notice.id)}
                        className="text-error opacity-0 group-hover:opacity-100 transition-opacity hover:underline text-xs font-semibold"
                      >
                        Delete
                      </button>
                    </div>
                    <span className="text-[10px] text-on-surface-variant block font-medium">
                      Posted: {new Date(notice.created_at).toLocaleDateString("en-IN")} at {new Date(notice.created_at).toLocaleTimeString("en-IN", { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <p className="text-sm text-on-surface-variant leading-relaxed whitespace-pre-wrap">{notice.body}</p>
                  </div>
                  
                  {/* Share button */}
                  <div className="flex justify-end border-t border-outline-variant/30 pt-xs">
                    <button 
                      onClick={() => handleWhatsAppBroadcast(notice)}
                      className="bg-green-500 hover:bg-green-600 text-white px-md py-1 rounded text-xs font-semibold flex items-center gap-xs"
                    >
                      <span className="material-symbols-outlined text-xs">share</span> WhatsApp Broadcast
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
