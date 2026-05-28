import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Use service role key to bypass RLS for student library lookup
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder-url.supabase.co";
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "placeholder-key";
const supabase = createClient(supabaseUrl, supabaseServiceKey);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const libraryId = searchParams.get("library_id");

  if (!libraryId) {
    return NextResponse.json({ error: "library_id is required" }, { status: 400 });
  }

  try {
    // Fetch library details
    const { data: library, error } = await supabase
      .from("libraries")
      .select("id, name, address, city, created_at")
      .eq("id", libraryId)
      .maybeSingle();

    if (error) {
      console.error("Error fetching library details:", error);
      return NextResponse.json({ error: "Database error" }, { status: 500 });
    }

    if (!library) {
      return NextResponse.json({ error: "Library not found" }, { status: 404 });
    }

    // Fetch shifts for this library
    const { data: shifts } = await supabase
      .from("shifts")
      .select("id, name, start_time, end_time")
      .eq("library_id", libraryId)
      .order("start_time", { ascending: true });

    // Count total active students
    const { count: studentCount } = await supabase
      .from("students")
      .select("id", { count: "exact", head: true })
      .eq("library_id", libraryId)
      .eq("status", "active");

    // Count total seats
    const { count: seatCount } = await supabase
      .from("seats")
      .select("id", { count: "exact", head: true })
      .eq("library_id", libraryId);

    // Generate the short library code (same as settings page)
    const libraryCode = library.id.split("-").join("").substring(0, 12).toUpperCase();

    return NextResponse.json({
      ...library,
      library_code: libraryCode,
      shifts: shifts || [],
      student_count: studentCount || 0,
      seat_count: seatCount || 0,
    });
  } catch (err: any) {
    console.error("Library details error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
