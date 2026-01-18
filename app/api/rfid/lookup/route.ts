import { getSupabaseServerClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const rfid = searchParams.get("rfid")

    if (!rfid) {
      return NextResponse.json({ error: "RFID parameter is required" }, { status: 400 })
    }

    const supabase = await getSupabaseServerClient()

    // Find patient by RFID
    const { data: patient, error } = await supabase
      .from("patients")
      .select("id, full_name, email, date_of_birth, rfid_wristband_id")
      .eq("rfid_wristband_id", rfid)
      .single()

    if (error) {
      if (error.code === "PGRST116") {
        // No patient found
        return NextResponse.json({ patient: null }, { status: 200 })
      }
      throw error
    }

    return NextResponse.json({ patient }, { status: 200 })
  } catch (error: any) {
    console.error("RFID lookup error:", error)
    return NextResponse.json(
      { error: error.message || "Failed to lookup patient" },
      { status: 500 }
    )
  }
}
