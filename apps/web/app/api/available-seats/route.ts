import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const library_id = searchParams.get("library_id");
    const shift_id = searchParams.get("shift_id");

    if (!library_id || !shift_id) {
      return NextResponse.json({ error: "Missing required parameters." }, { status: 400 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json({ error: "Server configuration error: Database not setup." }, { status: 500 });
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });

    // Fetch all seats in this library
    const { data: allSeats, error: seatsErr } = await supabaseAdmin
      .from("seats")
      .select("id, seat_number, status")
      .eq("library_id", library_id);

    if (seatsErr) throw seatsErr;

    // Fetch all students (active or suspended requests) currently assigned to this shift
    const { data: studentsInShift, error: studentsErr } = await supabaseAdmin
      .from("students")
      .select("seat_id")
      .eq("library_id", library_id)
      .eq("shift_id", shift_id)
      .not("seat_id", "is", null);

    if (studentsErr) throw studentsErr;

    // Identify occupied seats (this includes seats requested by pending students)
    const occupiedSeatIds = studentsInShift.map((s) => s.seat_id);

    // Filter available seats
    const freeSeats = (allSeats || [])
      .filter((seat) => !occupiedSeatIds.includes(seat.id))
      .sort((a, b) => {
        const numA = parseInt(a.seat_number.replace(/\D/g, ""), 10) || 0;
        const numB = parseInt(b.seat_number.replace(/\D/g, ""), 10) || 0;
        return numA - numB;
      });

    return NextResponse.json({ seats: freeSeats });
  } catch (err: any) {
    console.error("Available seats API error:", err);
    return NextResponse.json({ error: err.message || "Internal Server Error" }, { status: 500 });
  }
}
