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

    const { email, password, name, phone } = await req.json();
    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
    }

    // 1. Get the caller's user ID from the token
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

    // 3. Create the student auth user
    const { data: authData, error: authErr } = await adminClient.auth.admin.createUser({
      email: email.trim().toLowerCase(),
      password,
      email_confirm: true,
      user_metadata: {
        name,
        phone,
        role: "student",
      },
    });

    if (authErr) {
      console.error("Create student auth user error:", authErr);
      if (authErr.message?.includes("already been registered") || authErr.message?.includes("already exists")) {
        return NextResponse.json({ error: "This email is already registered. Please use a different email." }, { status: 400 });
      }
      return NextResponse.json({ error: authErr.message }, { status: 500 });
    }

    if (!authData?.user) {
      return NextResponse.json({ error: "Failed to create user account." }, { status: 500 });
    }

    return NextResponse.json({ success: true, userId: authData.user.id });
  } catch (err: any) {
    console.error("Create student user error:", err);
    return NextResponse.json({ error: err.message || "Failed to create student account" }, { status: 500 });
  }
}
