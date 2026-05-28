import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { library_id, name, phone, email, password, guardian_name, guardian_phone, id_proof_url, photo_url, shift_id, seat_id } = body;

    if (!library_id || !name || !phone || !email || !password || !shift_id || !seat_id) {
      return NextResponse.json({ error: "Missing required fields. Please fill all fields including email and password." }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
    }

    // Use service role key to bypass RLS for anonymous registration
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json({ error: "Server configuration error: Database not setup." }, { status: 500 });
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    });

    // 1. Create Supabase Auth user with email and password
    const { data: authData, error: authErr } = await supabaseAdmin.auth.admin.createUser({
      email: email.trim().toLowerCase(),
      password,
      email_confirm: true, // Auto-confirm so student can login immediately
      user_metadata: {
        name,
        phone,
        role: "student",
      },
    });

    if (authErr) {
      console.error("Auth user creation error:", authErr);
      if (authErr.message?.includes("already been registered") || authErr.message?.includes("already exists")) {
        return NextResponse.json({ error: "This email is already registered. Please use a different email or login." }, { status: 400 });
      }
      return NextResponse.json({ error: authErr.message }, { status: 500 });
    }

    if (!authData?.user) {
      return NextResponse.json({ error: "Failed to create user account." }, { status: 500 });
    }

    // 2. Insert Student record into database
    const { error: dbErr } = await supabaseAdmin
      .from("students")
      .insert({
        library_id,
        user_id: authData.user.id,
        name,
        phone,
        email: email.trim().toLowerCase(),
        guardian_name,
        guardian_phone,
        id_proof_url,
        photo_url,
        shift_id,
        seat_id,
        status: "suspended", // Pending status until owner approves
        joined_at: new Date().toISOString(),
      });

    if (dbErr) {
      console.error("Supabase insert error:", dbErr);
      // Rollback: delete the auth user if DB insert fails
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id);

      if (dbErr.code === "23505" || dbErr.message.includes("duplicate key")) {
        return NextResponse.json({ error: "This phone number is already registered with this library." }, { status: 400 });
      }
      return NextResponse.json({ error: dbErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Registration route error:", err);
    return NextResponse.json({ error: err.message || "Internal Server Error" }, { status: 500 });
  }
}
