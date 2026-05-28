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

    const { studentUserId, newPassword } = await req.json();
    if (!studentUserId || !newPassword) {
      return NextResponse.json({ error: "Missing studentUserId or newPassword" }, { status: 400 });
    }

    if (newPassword.length < 6) {
      return NextResponse.json({ error: "Password must be at least 6 characters long" }, { status: 400 });
    }

    // 1. Create a transient user supabase client to authenticate the sender
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: { user }, error: userError } = await userClient.auth.getUser(token);
    if (userError || !user) {
      return NextResponse.json({ error: "Unauthorized session" }, { status: 401 });
    }

    // 2. Retrieve owner details
    const { data: owner, error: ownerErr } = await userClient
      .from("library_owners")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (ownerErr || !owner) {
      return NextResponse.json({ error: "Forbidden: Not registered as library owner" }, { status: 403 });
    }

    // 3. Retrieve owner's library ID
    const { data: library, error: libErr } = await userClient
      .from("libraries")
      .select("id")
      .eq("owner_id", owner.id)
      .single();

    if (libErr || !library) {
      return NextResponse.json({ error: "Library not found for owner" }, { status: 404 });
    }

    // 4. Verify the student exists and is linked to this owner's library
    const { data: student, error: studentErr } = await userClient
      .from("students")
      .select("id")
      .eq("user_id", studentUserId)
      .eq("library_id", library.id)
      .single();

    if (studentErr || !student) {
      return NextResponse.json({ error: "Student not found in this library scope" }, { status: 404 });
    }

    // 5. Reset student password via admin client
    const adminClient = getServiceSupabase();
    const { error: updateError } = await adminClient.auth.admin.updateUserById(
      studentUserId,
      { password: newPassword }
    );

    if (updateError) {
      console.error("Admin user password update error:", updateError);
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: "Student password updated successfully" });
  } catch (err: any) {
    console.error("Student password reset handler error:", err);
    return NextResponse.json({ error: err.message || "Failed to reset student password" }, { status: 500 });
  }
}
