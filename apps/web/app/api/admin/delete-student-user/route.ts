import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getServiceSupabase } from "@lunalib/db";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return NextResponse.json({ error: "Missing authorization token" }, { status: 401 });
    }
    const token = authHeader.replace("Bearer ", "");

    const { studentUserId } = await req.json();
    if (!studentUserId) {
      return NextResponse.json({ error: "Missing studentUserId" }, { status: 400 });
    }

    // 1. Get caller's user ID from the token
    const anonClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user: caller }, error: callerErr } = await anonClient.auth.getUser(token);
    if (callerErr || !caller) {
      return NextResponse.json({ error: "Unauthorized session" }, { status: 401 });
    }

    // 2. Verify the caller is a library owner (use service role to bypass RLS)
    const adminClient = getServiceSupabase();
    const { data: owner } = await adminClient
      .from("library_owners")
      .select("id")
      .eq("user_id", caller.id)
      .single();

    if (!owner) {
      return NextResponse.json({ error: "Forbidden: Not a library owner" }, { status: 403 });
    }

    // 3. Delete the auth user
    const { error: deleteError } = await adminClient.auth.admin.deleteUser(studentUserId);

    if (deleteError) {
      console.error("Delete auth user error:", deleteError);
      return NextResponse.json({ error: deleteError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Delete student user error:", err);
    return NextResponse.json({ error: err.message || "Failed to delete user" }, { status: 500 });
  }
}
