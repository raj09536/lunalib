import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Use service role key to bypass RLS for this specific read-only query
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder-url.supabase.co";
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "placeholder-key";
const supabase = createClient(supabaseUrl, supabaseServiceKey);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.json({ error: "Code is required" }, { status: 400 });
  }

  try {
    // Fetch all libraries (using service role, this will work)
    const { data: libraries, error } = await supabase
      .from("libraries")
      .select("id, name");

    if (error) {
      console.error("Error fetching libraries:", error);
      return NextResponse.json({ error: "Database error" }, { status: 500 });
    }

    // Find the matching library
    const libraryMatch = libraries?.find((lib) => {
      // Direct UUID match
      if (lib.id === code) return true;
      // Short code match
      const shortCode = lib.id.split('-').join('').substring(0, 12).toUpperCase();
      return shortCode === code.toUpperCase();
    });

    if (!libraryMatch) {
      return NextResponse.json({ error: "Library not found" }, { status: 404 });
    }

    // Fetch shifts for this library
    const { data: shifts, error: shiftsError } = await supabase
      .from("shifts")
      .select("id, name, start_time, end_time")
      .eq("library_id", libraryMatch.id)
      .order("start_time", { ascending: true });

    return NextResponse.json({
      id: libraryMatch.id,
      name: libraryMatch.name,
      shifts: shifts || [],
    });
  } catch (err: any) {
    console.error("Verification error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
